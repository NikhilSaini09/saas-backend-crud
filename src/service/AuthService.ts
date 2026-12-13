import { FastifyInstance } from 'fastify';
import { constants as httpConstants } from 'http2';
import { TAuthTokenResult } from '../apps/auth/auth.types.js';
import { generateRefreshToken, issueEncryptedAccessToken, toSafeUser } from '../apps/auth/helpers/tokenHelper.js';
import { AuthRepoProvider } from '../data/factories/AuthRepoProvider.js';
import { cacheService } from '../infra/cache/CacheService.js';
import { TJwtPayload } from '../plugin/index.js';
import { ErrorCodeEnum, TUser } from '../types/common.js';
import { ACCESS_TOKEN_TTL_SECONDS, USERS_LIST_CACHE_KEY } from '../types/constants.js';
import { getAuthUserCacheKey, getRevokedSessionCacheKey } from '../utils/cacheUtil.js';
import { AppError } from '../utils/errorUtil.js';

export class AuthService {
    async register(
        server: FastifyInstance,
        input: { name: string; email: string; password: string }
    ): Promise<TAuthTokenResult['result']> {
        const authRepo = AuthRepoProvider.getAuthRepo();
        const normalizedEmail = input.email.trim().toLowerCase();

        const existingUser = await authRepo.getUserByEmail(normalizedEmail);
        if(existingUser) {
            throw new AppError('User with this email already exists', httpConstants.HTTP_STATUS_CONFLICT, ErrorCodeEnum.CONFLICT);
        }

        const passwordHash = await server.hashPassword(input.password);
        const createdUser = await authRepo.createUser({
            name: input.name,
            email: normalizedEmail,
            passwordHash
        });

        await cacheService.delete(USERS_LIST_CACHE_KEY);

        const { rawRefreshToken, refreshTokenExpiresAt } = generateRefreshToken();
        const tokenHash = server.hashToken(rawRefreshToken);
        const sessionId = await authRepo.createRefreshToken({
            userId: createdUser.id!,
            tokenHash,
            expiresAt: refreshTokenExpiresAt
        });

        const curUser = toSafeUser(createdUser);
        const { accessToken, accessTokenExpiresAt } = await issueEncryptedAccessToken(server, curUser, sessionId);

        return {
            accessToken,
            accessTokenExpiresAt,
            refreshToken: rawRefreshToken,
            refreshTokenExpiresAt: refreshTokenExpiresAt.toISOString(),
            user: curUser
        };
    }

    async login(
        server: FastifyInstance,
        input: { email: string; password: string }
    ): Promise<TAuthTokenResult['result']> {
        const authRepo = AuthRepoProvider.getAuthRepo();
        const user = await authRepo.getUserWithPasswordByEmail(input.email);
        if(!user || !user.isActive || !user.passwordHash) {
            throw new AppError('Authentication failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        const isValidPassword = await server.verifyPassword(input.password, user.passwordHash);
        if(!isValidPassword) {
            throw new AppError('Authentication failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        const { rawRefreshToken, refreshTokenExpiresAt } = generateRefreshToken();
        const tokenHash = server.hashToken(rawRefreshToken);

        const sessionId = await authRepo.createRefreshToken({
            userId: user.id,
            tokenHash,
            expiresAt: refreshTokenExpiresAt
        });

        const curUser = toSafeUser(user);
        const { accessToken, accessTokenExpiresAt } = await issueEncryptedAccessToken(server, curUser, sessionId);

        return {
            accessToken,
            accessTokenExpiresAt,
            refreshToken: rawRefreshToken,
            refreshTokenExpiresAt: refreshTokenExpiresAt.toISOString(),
            user: curUser
        };
    }

    async refreshSession(
        server: FastifyInstance,
        input: { email: string; refreshToken: string }
    ): Promise<TAuthTokenResult['result']> {
        const authRepo = AuthRepoProvider.getAuthRepo();
        const oldTokenHash = server.hashToken(input.refreshToken);
        const { rawRefreshToken, refreshTokenExpiresAt } = generateRefreshToken();
        const newTokenHash = server.hashToken(rawRefreshToken);

        const rotated = await authRepo.rotateRefreshToken(
            input.email,
            oldTokenHash,
            newTokenHash,
            refreshTokenExpiresAt
        );
        if(!rotated) {
            throw new AppError('Authentication failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        await cacheService.set(
            getRevokedSessionCacheKey(rotated.previousSessionId),
            true,
            ACCESS_TOKEN_TTL_SECONDS
        );

        const user = toSafeUser(rotated.user);
        const { accessToken, accessTokenExpiresAt } = await issueEncryptedAccessToken(server, user, rotated.newSessionId);

        return {
            accessToken,
            accessTokenExpiresAt,
            refreshToken: rawRefreshToken,
            refreshTokenExpiresAt: refreshTokenExpiresAt.toISOString(),
            user
        };
    }

    async logout(server: FastifyInstance, userId: string, encryptedAccessToken: string): Promise<void> {
        const signedJwt = server.decryptSessionToken(encryptedAccessToken);
        const decoded = server.jwt.verify<TJwtPayload>(signedJwt);

        if(!decoded.sub || !decoded.sid || decoded.sub !== userId) {
            throw new AppError('Authentication failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        await authRepo.revokeRefreshToken(userId, decoded.sid);

        const nowSeconds = Math.floor(Date.now() / 1000);
        const remainingTtl = decoded.exp ? Math.max(1, decoded.exp - nowSeconds) : ACCESS_TOKEN_TTL_SECONDS;

        await Promise.all([
            cacheService.set(getRevokedSessionCacheKey(decoded.sid), true, remainingTtl),
            cacheService.delete(getAuthUserCacheKey(userId))
        ]);
    }

    async getCurrentUser(userId: string): Promise<TUser> {
        const authRepo = AuthRepoProvider.getAuthRepo();
        const dbUser = await authRepo.getUserById(userId);
        if(!dbUser) {
            throw new AppError('User not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.USER_NOT_FOUND);
        }

        return toSafeUser(dbUser);
    }
}

export const authService = new AuthService();
