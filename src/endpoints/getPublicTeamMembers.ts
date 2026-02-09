import { requestPublicAPI } from '../requestApi.js';

export type PublicTeamMembersOrder = 'ASC' | 'DESC';
export type PublicTeamMembersOrderBy = 'joinedDate' | 'email';

export interface PublicTeamMember {
    email: string;
    status: 'accepted' | 'proposed' | 'removed' | 'unproposed';
    joinedDate: number | null;
    lastUpdateDate: number | null;
    invitedDate: number | null;
    removedDate: number | null;
    language: string;
    passwordsTotal: number | null;
    name: string | null;
    role: {
        billingAdmin: boolean;
        teamAdmin: boolean;
        groupManager: boolean;
    };
    authentication?: {
        type: 'sso' | 'email_token' | 'totp_device_registration' | 'totp_login';
        lastUpdateDate: number | null;
    } | null;
    passwordHealth: {
        score: number | null;
        reusedPasswords: number | null;
        reusedDistinctPasswords: number | null;
        weakPasswords: number | null;
        compromisedPasswords: number | null;
        averagePasswordStrength: number | null;
        passwordStrength0_19Total: number | null;
        passwordStrength20_39Total: number | null;
        passwordStrength40_59Total: number | null;
        passwordStrength60_79Total: number | null;
        passwordStrength80_100Total: number | null;
        safePasswords: number | null;
    };
}

export interface PublicTeamMembersResponse {
    members: PublicTeamMember[];
    page: number;
    pages: number;
}

export interface GetPublicTeamMembersParams {
    token: string;
    page?: number;
    limit?: number;
    order?: PublicTeamMembersOrder;
    orderBy?: PublicTeamMembersOrderBy;
}

export const getPublicTeamMembers = (params: GetPublicTeamMembersParams) => {
    const { token, page, limit, order, orderBy } = params;
    return requestPublicAPI<PublicTeamMembersResponse>({
        path: 'teams/Members',
        token,
        payload: {
            page,
            limit,
            order,
            orderBy,
        },
    });
};
