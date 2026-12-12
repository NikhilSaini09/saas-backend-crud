import { TAuthUserWithPassword, TCreateRefreshTokenInput, TPrismaUser } from '../../data.types.js';

export type TRotatedRefreshSession = {
    previousSessionId: string;
    newSessionId: string;
    user: TPrismaUser;
};

export interface IAuthRepo {
    getSuperAdminClientRoleId(): Promise<string | null>;
    isUserSuperAdmin(userId: string): Promise<boolean>;
    listUsers(): Promise<TPrismaUser[]>;
    getUserWithPasswordByEmail(email: string): Promise<TAuthUserWithPassword | null>;
    createRefreshToken(data: TCreateRefreshTokenInput): Promise<string>;
    rotateRefreshToken(
        oldTokenHash: string,
        newTokenHash: string,
        newExpiresAt: Date
    ): Promise<TRotatedRefreshSession | null>;
    getActiveUserAndSession(userId: string, sessionId: string): Promise<TPrismaUser | null>;
}