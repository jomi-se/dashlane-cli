import type { LocalConfiguration } from '../../src/types.js';

const ENV_KEY = 'DCLI_TEST_LOCAL_CONFIGURATION';

export const parseTestLocalConfiguration = (rawConfig: string, opts: { envKey?: string } = {}): LocalConfiguration => {
    const envKey = opts.envKey ?? ENV_KEY;

    let parsed: Record<string, unknown>;
    try {
        parsed = JSON.parse(rawConfig) as Record<string, unknown>;
    } catch {
        throw new Error(`Invalid ${envKey}: must be valid JSON.`);
    }

    const requiredString = (key: string) => {
        const value = parsed[key];
        if (typeof value !== 'string' || value.length === 0) {
            throw new Error(`Invalid ${envKey}: "${key}" must be a non-empty string.`);
        }
        return value;
    };

    const requiredBoolean = (key: string) => {
        const value = parsed[key];
        if (typeof value !== 'boolean') {
            throw new Error(`Invalid ${envKey}: "${key}" must be a boolean.`);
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

export const getTestLocalConfiguration = (params?: {
    envKey?: string;
    fallback?: LocalConfiguration;
}): LocalConfiguration => {
    const envKey = params?.envKey ?? ENV_KEY;
    const raw = process.env[envKey];
    if (typeof raw === 'string' && raw.length > 0) {
        return parseTestLocalConfiguration(raw, { envKey });
    }

    if (params?.fallback) return params.fallback;
    throw new Error(`Missing ${envKey}.`);
};
