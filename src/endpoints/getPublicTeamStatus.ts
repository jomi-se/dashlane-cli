import { requestPublicAPI } from '../requestApi.js';

export interface PublicTeamStatus {
    seats: {
        active: number;
        pending: number;
        extraFree: number;
        remaining: number;
    };
    creationDate: number;
    name: string;
    sso: {
        enabled: boolean;
        domains: {
            name: string;
            usersTotal: number;
        }[];
    };
}

export const getPublicTeamStatus = (params: { token: string }) =>
    requestPublicAPI<PublicTeamStatus>({
        path: 'teams/Status',
        token: params.token,
        payload: {},
    });
