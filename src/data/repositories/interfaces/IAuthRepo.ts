import { TAuthUserWithPassword, TCreateRefreshTokenInput, TPrismaUser, TRotateRefreshSession } from '../../data.types.js';

export interface IAuthRepo {
    getSuperAdminClientRoleId(): Promise<string | null>;
    isUserSuperAdmin(userId: string): Promise<boolean>;
    listUsers(): Promise<TPrismaUser[]>;
    getUserWithPasswordByEmail(email: string): Promise<TAuthUserWithPassword | null>;
    createRefreshToken(data: TCreateRefreshTokenInput): Promise<string>;
    verifyEmailAndTokenHash(email: string, tokenHash: string): Promise<boolean>;
    rotateRefreshToken(oldTokenHash: string, newTokenHash: string, newExpiresAt: Date): Promise<TRotateRefreshSession | null>;
    getActiveUserAndSession(userId: string, sessionId: string): Promise<TPrismaUser | null>;
}