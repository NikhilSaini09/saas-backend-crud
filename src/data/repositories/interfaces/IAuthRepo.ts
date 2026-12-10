import { TAuthUserWithPassword, TCreateRefreshTokenInput, TPrismaUser } from '../../data.types.js';

export interface IAuthRepo {
    getSuperAdminClientRoleId(): Promise<string | null>;
    isUserSuperAdmin(userId: string): Promise<boolean>;
    listUsers(): Promise<TPrismaUser[]>;
    getUserWithPasswordByEmail(email: string): Promise<TAuthUserWithPassword | null>;
    createRefreshToken(data: TCreateRefreshTokenInput): Promise<void>;
    getActiveUserByTokenHash(tokenHash: string): Promise<TPrismaUser | null>;
}