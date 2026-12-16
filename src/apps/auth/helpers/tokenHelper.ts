import crypto from 'crypto';
import { TPrismaUser } from '../../../data/data.types.js';
import { SystemRoleEnum, TUser } from '../../../types/common.js';
import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_SECONDS } from '../../../types/constants.js';
import { FastifyInstance } from 'fastify';
import { TJwtPayload } from '../../../plugin/index.js';
import { cacheService } from '../../../infra/cache/CacheService.js';
import { getAuthUserCacheKey } from '../../../utils/cache.js';

export const toSafeUser = (user: TPrismaUser): TUser => ({
    id: user.id!,
    name: user.name,
    email: user.email,
    systemRole: user.systemRole as SystemRoleEnum,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString()
});

export const generateRefreshToken = (): {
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
): Promise<{ accessToken: string, accessTokenExpiresAt: string }> => {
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

    await cacheService.set(getAuthUserCacheKey(user.id), user, ACCESS_TOKEN_TTL_SECONDS);

    return { accessToken, accessTokenExpiresAt };
};