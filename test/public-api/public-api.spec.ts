import assert from 'node:assert/strict';
import nock from 'nock';

import { initLogger } from '../../src/logger.js';
import {
    getPublicAPITeamPasswordHealthHandler,
    getPublicAPITeamStatusHandler,
    getPublicAPITimeHandler,
    listPublicAPITeamMembersDeviceInformationHandler,
    listPublicAPITeamMembersHandler,
} from '../../src/command-handlers/public-api/team.js';
import { createPublicAPIKey } from '../../src/endpoints/index.js';
import type { LocalConfiguration } from '../../src/types.js';
import { getTestLocalConfiguration } from '../helpers/localConfiguration.js';

describe('Public API mocked calls', () => {
    const originalEnv = { ...process.env };
    let localConfiguration: LocalConfiguration;

    const asRecord = (value: unknown): Record<string, unknown> => {
        assert.ok(value !== null && typeof value === 'object');
        return value as Record<string, unknown>;
    };

    before(() => {
        initLogger({ debugLevel: 'info' });

        // In production this comes from local storage + keychain. In tests we inject it explicitly.
        localConfiguration = getTestLocalConfiguration({
            fallback: {
                login: 'test.user@example.com',
                masterPassword: 'test-password',
                shouldNotSaveMasterPassword: true,
                isSSO: false,
                localKey: Buffer.from('test-local-key'),
                accessKey: 'test-access-key',
                secretKey: 'test-secret-key',
            },
        });

        process.env.DASHLANE_PUBLIC_API_TOKEN = 'DLP_team_abc_pub_access_pub_secret';

        nock.disableNetConnect();
    });

    after(() => {
        nock.enableNetConnect();
        nock.cleanAll();

        // Restore the previous environment without replacing process.env itself.
        for (const key of Object.keys(process.env)) {
            if (!(key in originalEnv)) delete process.env[key];
        }
        for (const [key, value] of Object.entries(originalEnv)) {
            process.env[key] = value;
        }
    });

    afterEach(() => {
        // Ensure a clean slate for the next test even if an assertion fails.
        nock.cleanAll();
    });

    it('runs public API commands against nock mocks', async () => {
        const api = nock('https://api.dashlane.com')
            .post('/v1/partners/CreatePublicAPIKey', (body) => {
                const bodyRecord = asRecord(body);
                assert.equal(bodyRecord.description, 'demo key');
                assert.equal(bodyRecord.origin, 'server_cli');
                return true;
            })
            .reply(200, {
                requestId: 'req_123',
                data: {
                    teamUuid: 'team_abc',
                    accessKey: 'pub_access',
                    secretKey: 'pub_secret',
                },
            })
            .post('/public/teams/Status')
            .matchHeader('authorization', 'Bearer DLP_team_abc_pub_access_pub_secret')
            .reply(200, {
                requestId: 'req_status',
                data: {
                    seats: { active: 1, pending: 0, extraFree: 0, remaining: 4 },
                    creationDate: 1700000000,
                    name: 'Demo Team',
                    sso: { enabled: false, domains: [] },
                },
            })
            .post('/public/teams/Members', (body) => {
                const bodyRecord = asRecord(body);
                assert.equal(bodyRecord.page, 0);
                assert.equal(bodyRecord.limit, 100);
                assert.equal(bodyRecord.order, 'ASC');
                assert.equal(bodyRecord.orderBy, 'email');
                return true;
            })
            .matchHeader('authorization', 'Bearer DLP_team_abc_pub_access_pub_secret')
            .reply(200, {
                requestId: 'req_members',
                data: {
                    members: [
                        {
                            email: 'user@example.com',
                            status: 'accepted',
                            joinedDate: 1700000000,
                            lastUpdateDate: 1700000100,
                            invitedDate: 1699990000,
                            removedDate: null,
                            language: 'en',
                            passwordsTotal: 10,
                            name: 'User One',
                            role: { billingAdmin: false, teamAdmin: true, groupManager: false },
                            authentication: { type: 'totp_login', lastUpdateDate: 1700000200 },
                            passwordHealth: {
                                score: 90,
                                reusedPasswords: 0,
                                reusedDistinctPasswords: 0,
                                weakPasswords: 0,
                                compromisedPasswords: 0,
                                averagePasswordStrength: 90,
                                passwordStrength0_19Total: 0,
                                passwordStrength20_39Total: 0,
                                passwordStrength40_59Total: 2,
                                passwordStrength60_79Total: 3,
                                passwordStrength80_100Total: 5,
                                safePasswords: 10,
                            },
                        },
                    ],
                    page: 0,
                    pages: 1,
                },
            })
            .post('/public/teams/MembersDeviceInformation', (body) => {
                const bodyRecord = asRecord(body);
                assert.deepEqual(bodyRecord.emails, ['user@example.com']);
                return true;
            })
            .matchHeader('authorization', 'Bearer DLP_team_abc_pub_access_pub_secret')
            .reply(200, {
                requestId: 'req_devices',
                data: {
                    devices: [
                        {
                            name: 'MacBook Pro',
                            platform: 'desktop_macos',
                            appVersion: '1.0.0',
                            creationDate: 1700000000,
                            lastUpdateDate: 1700000100,
                            lastActivityDate: 1700000200,
                            userEmail: 'user@example.com',
                            model: 'MacBookPro',
                            osVersion: '14.0',
                        },
                    ],
                },
            })
            .post('/public/teams/PasswordHealth', (body) => {
                const bodyRecord = asRecord(body);
                assert.equal(bodyRecord.numberOfDays, 30);
                return true;
            })
            .matchHeader('authorization', 'Bearer DLP_team_abc_pub_access_pub_secret')
            .reply(200, {
                requestId: 'req_health',
                data: {
                    history: [
                        {
                            date: '2024-01-01',
                            score: 80,
                            passwordsTotal: 100,
                            safe: 70,
                            weak: 10,
                            reused: 15,
                            compromised: 5,
                        },
                    ],
                    current: {
                        score: 82,
                        passwordsTotal: 100,
                        safe: 72,
                        weak: 9,
                        reused: 14,
                        compromised: 5,
                    },
                },
            })
            .post('/public/time/GetRemoteTime')
            .reply(200, {
                requestId: 'req_time',
                data: { timestamp: 1700000000 },
            });

        const key = await createPublicAPIKey({ description: 'demo key', localConfiguration });
        const token = `DLP_${key.teamUuid}_${key.accessKey}_${key.secretKey}`;
        assert.equal(token, 'DLP_team_abc_pub_access_pub_secret');

        await getPublicAPITeamStatusHandler({});
        await listPublicAPITeamMembersHandler(0, 100, {
            order: 'ASC',
            orderBy: 'email',
            csv: false,
            humanReadable: false,
        });
        await listPublicAPITeamMembersDeviceInformationHandler({
            emails: 'user@example.com',
            csv: false,
            humanReadable: false,
        });
        await getPublicAPITeamPasswordHealthHandler({ days: 30 });
        await getPublicAPITimeHandler();

        assert.ok(api.isDone(), 'Expected all public API mocks to be called');
    });

    it('rejects using --csv with --human-readable', async () => {
        await assert.rejects(
            () =>
                listPublicAPITeamMembersHandler(0, 100, {
                    order: 'ASC',
                    orderBy: 'email',
                    csv: true,
                    humanReadable: true,
                }),
            /--csv and --human-readable/
        );

        await assert.rejects(
            () =>
                listPublicAPITeamMembersDeviceInformationHandler({
                    csv: true,
                    humanReadable: true,
                }),
            /--csv and --human-readable/
        );
    });
});
