import Database from 'better-sqlite3';
import { connect } from './connect.js';
import { prepareDB } from './prepare.js';
import { reset } from './reset.js';
import {
    CLI_VERSION,
    breakingChangesVersions,
    cliVersionLessThan,
    cliVersionToString,
    stringToCliVersion,
} from '../../cliVersion.js';
import { getLocalConfiguration } from '../crypto/index.js';
import { DeviceConfiguration, LocalConfiguration } from '../../types.js';
import { askIgnoreBreakingChanges } from '../../utils/dialogs.js';
import { sync } from '../../command-handlers/index.js';
import { userPresenceVerification } from '../auth/index.js';
import { logger } from '../../logger.js';

export interface ConnectAndPrepareParams {
    /* Is the vault automatically synchronized every hour */
    autoSync?: boolean;

    /* If the user logs in for the first time, does the master password not have to be saved */
    shouldNotSaveMasterPasswordIfNoDeviceKeys?: boolean;

    failIfNoDB?: true;

    /* Force the synchronization of the vault */
    forceSync?: boolean;
}

export const connectAndPrepare = async (
    params: ConnectAndPrepareParams
): Promise<{
    db: Database.Database;
    localConfiguration: LocalConfiguration;
    deviceConfiguration: DeviceConfiguration | null;
}> => {
    if (process.env.DCLI_TEST_MODE === '1' && process.env.DCLI_TEST_LOCAL_CONFIGURATION) {
        const localConfiguration = parseTestLocalConfiguration(process.env.DCLI_TEST_LOCAL_CONFIGURATION);
        const db = new Database(':memory:');
        return {
            db,
            localConfiguration,
            deviceConfiguration: null,
        };
    }

    const { autoSync, shouldNotSaveMasterPasswordIfNoDeviceKeys, failIfNoDB, forceSync } = params;
    const db = connect();
    db.serialize();

    // Create the tables and load the deviceConfiguration if it exists
    let deviceConfiguration = prepareDB({ db });
    if (failIfNoDB && !deviceConfiguration) {
        throw new Error('No device registered in the database');
    }

    await userPresenceVerification({ deviceConfiguration }).catch((error: Error) => {
        logger.error(`User presence verification failed: ${error.message}`);
        db.close();
        process.exit(1);
    });

    const localConfiguration = await getLocalConfiguration(
        db,
        deviceConfiguration,
        shouldNotSaveMasterPasswordIfNoDeviceKeys
    );

    // if the device was created for the first time we need to get the device credentials again
    if (!deviceConfiguration) {
        deviceConfiguration = prepareDB({ db });
    }

    if (deviceConfiguration && deviceConfiguration.version !== cliVersionToString(CLI_VERSION)) {
        const version = stringToCliVersion(deviceConfiguration.version);

        let breakingChanges = false;
        if (version instanceof Error) {
            breakingChanges = true;
            logger.debug(`Error in CLI version: ${version.message}`);
        } else {
            breakingChanges = cliVersionLessThan(CLI_VERSION, version);
            for (const breakingVersion of breakingChangesVersions) {
                if (cliVersionLessThan(version, breakingVersion)) {
                    breakingChanges = true;
                    break;
                }
            }
        }
        if (breakingChanges) {
            if (!(await askIgnoreBreakingChanges())) {
                reset({ db, localConfiguration });
                db.close();
                return connectAndPrepare(params);
            }
        }
        db.prepare('UPDATE device SET version = ? WHERE login = ?')
            .bind(cliVersionToString(CLI_VERSION), deviceConfiguration.login)
            .run();
    }

    if (
        (deviceConfiguration && ((autoSync === undefined && deviceConfiguration?.autoSync !== 0) || autoSync)) ||
        forceSync
    ) {
        const lastClientSyncTimestamp =
            (
                db
                    .prepare('SELECT lastClientSyncTimestamp FROM syncUpdates WHERE login = ?')
                    .get(localConfiguration.login) as {
                    lastClientSyncTimestamp?: number;
                }
            )?.lastClientSyncTimestamp || 0;

        // If there were no updates during last hour, synchronize the vault
        if (Date.now() / 1000 - lastClientSyncTimestamp > 3600 || forceSync) {
            await sync({ db, localConfiguration, deviceConfiguration });
        }
    }

    return {
        db,
        localConfiguration,
        deviceConfiguration,
    };
};

const parseTestLocalConfiguration = (rawConfig: string): LocalConfiguration => {
    let parsed: Record<string, unknown>;
    try {
        parsed = JSON.parse(rawConfig) as Record<string, unknown>;
    } catch {
        throw new Error('Invalid DCLI_TEST_LOCAL_CONFIGURATION: must be valid JSON.');
    }

    const requiredString = (key: string) => {
        const value = parsed[key];
        if (typeof value !== 'string' || value.length === 0) {
            throw new Error(`Invalid DCLI_TEST_LOCAL_CONFIGURATION: "${key}" must be a non-empty string.`);
        }
        return value;
    };

    const requiredBoolean = (key: string) => {
        const value = parsed[key];
        if (typeof value !== 'boolean') {
            throw new Error(`Invalid DCLI_TEST_LOCAL_CONFIGURATION: "${key}" must be a boolean.`);
        }
        return value;
    };

    const localKeyBase64 = typeof parsed.localKeyBase64 === 'string' ? parsed.localKeyBase64 : null;
    const localKeyHex = typeof parsed.localKeyHex === 'string' ? parsed.localKeyHex : null;
    const localKey = localKeyBase64
        ? Buffer.from(localKeyBase64, 'base64')
        : localKeyHex
          ? Buffer.from(localKeyHex, 'hex')
          : Buffer.alloc(0);

    return {
        login: requiredString('login'),
        masterPassword: requiredString('masterPassword'),
        shouldNotSaveMasterPassword: requiredBoolean('shouldNotSaveMasterPassword'),
        isSSO: requiredBoolean('isSSO'),
        localKey,
        accessKey: requiredString('accessKey'),
        secretKey: requiredString('secretKey'),
    };
};
