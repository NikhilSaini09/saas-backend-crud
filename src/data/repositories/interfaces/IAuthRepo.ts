import {
    TAuthUserWithPassword,
    TCachedOrgMembership,
    TCreateRefreshTokenInput,
    TCreateUserInput,
    TPrismaUser,
    TRotateRefreshSession
} from '../../data.types.js';

export interface IAuthRepo {
    getSuperAdminClientRoleId(): Promise<string | null>;
    isUserSuperAdmin(userId: string): Promise<boolean>;
    listUsers(): Promise<TPrismaUser[]>;
    createUser(data: TCreateUserInput): Promise<TPrismaUser>;
    getUserById(userId: string): Promise<TPrismaUser | null>;
    getUserByEmail(email: string): Promise<TPrismaUser | null>;
    updateUserActiveStatus(userId: string, isActive: boolean): Promise<TPrismaUser | null>;
    getUserWithPasswordByEmail(email: string): Promise<TAuthUserWithPassword | null>;
    createRefreshToken(data: TCreateRefreshTokenInput): Promise<string>;
    revokeRefreshToken(userId: string, sessionId: string): Promise<boolean>;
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
    getOrgIdByScheduleId(scheduleId: number): Promise<number | null>;
}