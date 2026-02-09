import {
    createPublicAPIKeyHandler,
    getPublicAPITeamPasswordHealthHandler,
    getPublicAPITeamStatusHandler,
    getPublicAPITimeHandler,
    listPublicAPIKeysHandler,
    listPublicAPITeamMembersDeviceInformationHandler,
    listPublicAPITeamMembersHandler,
    revokePublicAPIKeyHandler,
} from '../../command-handlers';
import { logger } from '../../logger.js';
import { Command, Option } from 'commander';
import { customParseInt } from '../../utils/index.js';

type CreateKeyFormat = 'bearer' | 'json' | 'export';

export const PublicAPICommands = (params: { teamGroup: Command }) => {
    const { teamGroup } = params;

    const publicAPIGroup = teamGroup.command('public-api').description('Public API operations');

    const createKeyAction = async (description: string, format: CreateKeyFormat) => {
        const token = await createPublicAPIKeyHandler(description);

        if (format === 'json') {
            logger.content(JSON.stringify({ token }));
            return;
        }

        if (format === 'export') {
            logger.success('Public API key created. Export it in your shell with:');
            logger.content(`export DASHLANE_PUBLIC_API_TOKEN=${token}`);
            return;
        }

        logger.success('The new Public API key has been generated, you can use it as a Bearer token in your requests:');
        logger.content(`Bearer ${token}`);
    };

    publicAPIGroup
        .command('create-key')
        .description('Generate a new Public API key')
        .argument('<description>', 'Description')
        .addOption(
            new Option('--format <format>', 'Output format').choices(['bearer', 'json', 'export']).default('bearer')
        )
        .action(async (description: string, options: { format: CreateKeyFormat }) => {
            await createKeyAction(description, options.format);
        });

    publicAPIGroup
        .command('list-keys')
        .description('List all Public API keys')
        .option('--json', 'Output in JSON format')
        .action(async (options: { json: boolean }) => {
            const publicAPIKeys = await listPublicAPIKeysHandler();

            if (options.json) {
                logger.content(JSON.stringify(publicAPIKeys));
            } else {
                console.table(
                    publicAPIKeys.publicAPIKeys.map((key) => ({
                        'Creation date': new Date(key.creationDateUnix).toISOString(),
                        'Update date': new Date(key.updateDateUnix).toISOString(),
                        'Invalidation date': key.invalidationDateUnix
                            ? new Date(key.invalidationDateUnix).toISOString()
                            : 'N/A',
                        'Access key': key.accessKey,
                        Description: key.description,
                        Origin: key.origin,
                        Valid: key.valid ? 'Yes' : 'No',
                    }))
                );
            }
        });

    publicAPIGroup
        .command('revoke-key')
        .description('Revoke a Public API key')
        .argument('<accessKey>', 'Access key')
        .action(async (accessKey: string) => {
            await revokePublicAPIKeyHandler(accessKey);

            logger.success('The Public API key has been revoked');
        });

    publicAPIGroup
        .command('status')
        .description('Get team status via Public API')
        .option('--token <token>', 'Public API token (defaults to DASHLANE_PUBLIC_API_TOKEN)')
        .action(getPublicAPITeamStatusHandler);

    publicAPIGroup
        .command('members')
        .description('List team members via Public API')
        .argument('[page]', 'Page number', customParseInt, 0)
        .argument('[limit]', 'Limit per page', customParseInt, 100)
        .addOption(new Option('--order <order>', 'Order results').choices(['ASC', 'DESC']).default('ASC'))
        .addOption(
            new Option('--order-by <field>', 'Field to sort by').choices(['email', 'joinedDate']).default('email')
        )
        .option('--token <token>', 'Public API token (defaults to DASHLANE_PUBLIC_API_TOKEN)')
        .option('--csv', 'Output in CSV format')
        .option('--human-readable', 'Output dates in human readable format')
        .action(listPublicAPITeamMembersHandler);

    publicAPIGroup
        .command('members-devices')
        .description('List devices for team members via Public API')
        .option('--emails <emails>', 'Comma-separated list of user emails')
        .option('--token <token>', 'Public API token (defaults to DASHLANE_PUBLIC_API_TOKEN)')
        .option('--csv', 'Output in CSV format')
        .option('--human-readable', 'Output dates in human readable format')
        .action(listPublicAPITeamMembersDeviceInformationHandler);

    publicAPIGroup
        .command('password-health')
        .description('Get team password health via Public API')
        .option('--days <days>', 'Number of days in history', customParseInt)
        .option('--token <token>', 'Public API token (defaults to DASHLANE_PUBLIC_API_TOKEN)')
        .action(getPublicAPITeamPasswordHealthHandler);

    publicAPIGroup.command('time').description('Get remote time (no auth required)').action(getPublicAPITimeHandler);
};
