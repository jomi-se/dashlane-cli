import { requestPublicAPI } from '../requestApi.js';

export interface PublicTeamMemberDevice {
    name: string | null;
    platform:
        | 'server_cli'
        | 'server_macosx'
        | 'server_win'
        | 'desktop_win'
        | 'desktop_macos'
        | 'server_catalyst'
        | 'server_iphone'
        | 'server_ipad'
        | 'server_ipod'
        | 'server_android'
        | 'web'
        | 'webaccess'
        | 'real_website'
        | 'website'
        | 'server_carbon_tests'
        | 'server_wac'
        | 'server_tac'
        | 'server_leeloo'
        | 'server_leeloo_dev'
        | 'server_standalone'
        | 'server_safari'
        | 'unitary_tests'
        | 'userSupport';
    appVersion: string;
    creationDate: number;
    lastUpdateDate: number;
    lastActivityDate: number;
    userEmail: string;
    model?: string;
    osVersion?: string;
}

export interface PublicTeamMembersDeviceInfoResponse {
    devices: PublicTeamMemberDevice[];
}

export const getPublicTeamMembersDeviceInformation = (params: { token: string; emails?: string[] }) =>
    requestPublicAPI<PublicTeamMembersDeviceInfoResponse>({
        path: 'teams/MembersDeviceInformation',
        token: params.token,
        payload: {
            emails: params.emails && params.emails.length > 0 ? params.emails : undefined,
        },
    });
