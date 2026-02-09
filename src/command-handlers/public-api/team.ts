import {
    getPublicTeamMembers,
    getPublicTeamMembersDeviceInformation,
    getPublicTeamPasswordHealth,
    getPublicTeamStatus,
    getPublicTime,
    PublicTeamMembersOrder,
    PublicTeamMembersOrderBy,
    PublicTeamMember,
    PublicTeamMemberDevice,
} from '../../endpoints/index.js';
import { logger } from '../../logger.js';
import { epochTimestampToIso, flattenJsonArrayOfObject, getPublicAPIToken, jsonToCsv } from '../../utils/index.js';

type PublicTeamMemberHumanReadable = Omit<
    PublicTeamMember,
    'joinedDate' | 'lastUpdateDate' | 'invitedDate' | 'removedDate' | 'authentication'
> & {
    joinedDate: string | null;
    lastUpdateDate: string | null;
    invitedDate: string | null;
    removedDate: string | null;
    authentication?: {
        type: NonNullable<PublicTeamMember['authentication']>['type'];
        lastUpdateDate: string | null;
    } | null;
};

type PublicTeamMemberDeviceHumanReadable = Omit<
    PublicTeamMemberDevice,
    'creationDate' | 'lastUpdateDate' | 'lastActivityDate'
> & {
    creationDate: string;
    lastUpdateDate: string;
    lastActivityDate: string;
};

interface PublicAPITokenOptions {
    token?: string;
}

interface PublicAPIMembersOptions extends PublicAPITokenOptions {
    order: PublicTeamMembersOrder;
    orderBy: PublicTeamMembersOrderBy;
    csv: boolean;
    humanReadable: boolean;
}

interface PublicAPIMembersDeviceOptions extends PublicAPITokenOptions {
    emails?: string;
    csv: boolean;
    humanReadable: boolean;
}

interface PublicAPIPasswordHealthOptions extends PublicAPITokenOptions {
    days?: number;
}

export const getPublicAPITeamStatusHandler = async (options: PublicAPITokenOptions) => {
    const token = getPublicAPIToken(options);
    const response = await getPublicTeamStatus({ token });
    logger.content(JSON.stringify(response));
};

export const listPublicAPITeamMembersHandler = async (
    page: number,
    limit: number,
    options: PublicAPIMembersOptions
) => {
    if (options.csv && options.humanReadable) {
        throw new Error('Options --csv and --human-readable cannot be used together');
    }

    const token = getPublicAPIToken(options);

    const response = await getPublicTeamMembers({
        token,
        page,
        limit,
        order: options.order,
        orderBy: options.orderBy,
    });

    const members = response.members;

    if (options.csv) {
        // CSV is intended to be stable/machine-friendly; keep raw epoch values.
        logger.content(jsonToCsv(flattenJsonArrayOfObject(members as unknown as Record<string, any>[])));
        return;
    }

    const membersForOutput: Array<PublicTeamMember | PublicTeamMemberHumanReadable> = options.humanReadable
        ? members.map((member) => ({
              ...member,
              joinedDate: member.joinedDate ? epochTimestampToIso(member.joinedDate) : null,
              lastUpdateDate: member.lastUpdateDate ? epochTimestampToIso(member.lastUpdateDate) : null,
              invitedDate: member.invitedDate ? epochTimestampToIso(member.invitedDate) : null,
              removedDate: member.removedDate ? epochTimestampToIso(member.removedDate) : null,
              authentication: member.authentication
                  ? {
                        ...member.authentication,
                        lastUpdateDate: member.authentication.lastUpdateDate
                            ? epochTimestampToIso(member.authentication.lastUpdateDate)
                            : null,
                    }
                  : null,
          }))
        : members;

    logger.content(
        JSON.stringify({
            ...response,
            members: membersForOutput,
        })
    );
};

export const listPublicAPITeamMembersDeviceInformationHandler = async (options: PublicAPIMembersDeviceOptions) => {
    if (options.csv && options.humanReadable) {
        throw new Error('Options --csv and --human-readable cannot be used together');
    }

    const token = getPublicAPIToken(options);
    const emails = options.emails
        ? options.emails
              .split(',')
              .map((email) => email.trim())
              .filter(Boolean)
        : undefined;

    const response = await getPublicTeamMembersDeviceInformation({
        token,
        emails,
    });

    const devices = response.devices;

    if (options.csv) {
        // CSV is intended to be stable/machine-friendly; keep raw epoch values.
        logger.content(jsonToCsv(flattenJsonArrayOfObject(devices as unknown as Record<string, any>[])));
        return;
    }

    const devicesForOutput: Array<PublicTeamMemberDevice | PublicTeamMemberDeviceHumanReadable> = options.humanReadable
        ? devices.map((device) => ({
              ...device,
              creationDate: epochTimestampToIso(device.creationDate),
              lastUpdateDate: epochTimestampToIso(device.lastUpdateDate),
              lastActivityDate: epochTimestampToIso(device.lastActivityDate),
          }))
        : devices;

    logger.content(
        JSON.stringify({
            ...response,
            devices: devicesForOutput,
        })
    );
};

export const getPublicAPITeamPasswordHealthHandler = async (options: PublicAPIPasswordHealthOptions) => {
    const token = getPublicAPIToken(options);
    const response = await getPublicTeamPasswordHealth({ token, numberOfDays: options.days });
    logger.content(JSON.stringify(response));
};

export const getPublicAPITimeHandler = async () => {
    const response = await getPublicTime();
    logger.content(JSON.stringify(response));
};
