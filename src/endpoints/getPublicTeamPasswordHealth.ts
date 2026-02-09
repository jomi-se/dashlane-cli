import { requestPublicAPI } from '../requestApi.js';

export interface PublicTeamPasswordHealthSnapshot {
    score: number;
    passwordsTotal: number;
    safe: number;
    weak: number;
    reused: number;
    compromised: number;
}

export interface PublicTeamPasswordHealthHistoryEntry extends PublicTeamPasswordHealthSnapshot {
    date: string;
}

export interface PublicTeamPasswordHealthResponse {
    history: PublicTeamPasswordHealthHistoryEntry[];
    current: PublicTeamPasswordHealthSnapshot;
}

export const getPublicTeamPasswordHealth = (params: { token: string; numberOfDays?: number }) =>
    requestPublicAPI<PublicTeamPasswordHealthResponse>({
        path: 'teams/PasswordHealth',
        token: params.token,
        payload: {
            numberOfDays: params.numberOfDays,
        },
    });
