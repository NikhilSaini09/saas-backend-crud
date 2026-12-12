import crypto from 'crypto';
import { FastifyInstance } from 'fastify';
import { TPrismaUser } from '../../data/data.types.js';
import { cacheService } from '../../infra/cache/CacheService.js';
import { SystemRoleEnum, TUser } from '../../types/common.js';
import { TJwtPayload } from './auth.types.js';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

export const toSafeUser = (user: TPrismaUser): TUser => ({
    id: user.id!,
    name: user.name,
    email: user.email,
    systemRole: user.systemRole as SystemRoleEnum,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString()
});

export const generateOpaqueRefreshToken = (): {
    rawRefreshToken: string;
    refreshTokenExpiresAt: Date;
} => ({
    rawRefreshToken: crypto.randomBytes(48).toString('hex'),
    refreshTokenExpiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000)
});

export const issueEncryptedAccessToken = async (
    server: FastifyInstance,
    user: TUser,
    refreshSessionId: string
): Promise<{ accessToken: string; accessTokenExpiresAt: string }> => {
    const jwtPayload: TJwtPayload = {
        sub: user.id,
        email: user.email,
        systemRole: user.systemRole,
        sid: refreshSessionId,
        jti: crypto.randomUUID()
    };

    const signedJwt = server.jwt.sign(jwtPayload, {
        expiresIn: ACCESS_TOKEN_TTL_SECONDS
    });
    const accessToken = server.encryptSessionId(signedJwt);
    const accessTokenExpiresAt = new Date(Date.now() + ACCESS_TOKEN_TTL_SECONDS * 1000).toISOString();

    await cacheService.set(`auth:user:${user.id}`, user, ACCESS_TOKEN_TTL_SECONDS);

    return { accessToken, accessTokenExpiresAt };
};
