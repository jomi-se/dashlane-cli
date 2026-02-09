import { requestPublicAPI } from '../requestApi.js';

export interface PublicTimeResponse {
    timestamp: number;
}

export const getPublicTime = () =>
    requestPublicAPI<PublicTimeResponse>({
        path: 'time/GetRemoteTime',
        payload: {},
    });
