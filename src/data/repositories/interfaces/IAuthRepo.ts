import {
    TAuthUserWithPassword,
    TCachedOrgMembership,
    TCreateRefreshTokenInput,
    TPrismaUser,
    TRotateRefreshSession
} from '../../data.types.js';

export interface IAuthRepo {
    getSuperAdminClientRoleId(): Promise<string | null>;
    isUserSuperAdmin(userId: string): Promise<boolean>;
    listUsers(): Promise<TPrismaUser[]>;
    getUserWithPasswordByEmail(email: string): Promise<TAuthUserWithPassword | null>;
    createRefreshToken(data: TCreateRefreshTokenInput): Promise<string>;
    rotateRefreshToken(
        email: string,
        oldTokenHash: string,
        newTokenHash: string,
        newExpiresAt: Date
    ): Promise<TRotateRefreshSession | null>;
    getActiveUserAndSession(userId: string, sessionId: string): Promise<TPrismaUser | null>;
    getUserOrgMembership(userId: string, orgId: number): Promise<TCachedOrgMembership>;
    getOrgIdByServiceId(serviceId: number): Promise<number | null>;
    getOrgIdByIncidentId(incidentId: number): Promise<number | null>;
}