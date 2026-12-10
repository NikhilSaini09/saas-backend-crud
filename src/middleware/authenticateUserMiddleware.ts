import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { SystemRoleEnum, TUser } from '../types/common.js';
import { unauthorizedErrorResponse } from './commonResponses.js';
import { AuthRepoProvider } from '../data/factories/AuthRepoProvider.js';
import { cacheService } from '../infra/cache/CacheService.js';
import { TJwtPayload } from '../apps/auth/auth.types.js';

const DEFAULT_CACHE_FALLBACK_TTL_SECONDS = 300;

export async function authenticateUserMiddleware(request: FastifyRequest, reply: FastifyReply) {
    try {
        const authHeader = request.headers['authorization'];

        if(!authHeader || !authHeader.startsWith('Bearer ')) {
            request.log.warn('Authorization Bearer header missing.');
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const encryptedToken = authHeader.slice('Bearer '.length).trim();
        if(!encryptedToken) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const signedJwt = request.server.decryptSessionToken(encryptedToken);
        const decoded = request.server.jwt.verify<TJwtPayload>(signedJwt);
        const tokenHash = request.server.hashToken(signedJwt);
        const sessionCacheKey = `auth:session:${tokenHash}`;

        let authenticatedUser = await cacheService.get<TUser>(sessionCacheKey);

        if(authenticatedUser) {
            if(!authenticatedUser.isActive || authenticatedUser.id !== decoded.sub) {
                await cacheService.delete(sessionCacheKey);
                return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
            }
        } else {
            const authRepo = AuthRepoProvider.getAuthRepo();
            const dbUser = await authRepo.getActiveUserByTokenHash(tokenHash);
            if(!dbUser || !dbUser.id || dbUser.id !== decoded.sub || !dbUser.isActive) {
                return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
            }

            authenticatedUser = {
                id: dbUser.id,
                name: dbUser.name,
                email: dbUser.email,
                systemRole: dbUser.systemRole as SystemRoleEnum,
                isActive: dbUser.isActive,
                createdAt: dbUser.createdAt.toISOString(),
                updatedAt: dbUser.updatedAt.toISOString()
            };

            const nowSeconds = Math.floor(Date.now() / 1000);
            const remainingTtl = decoded.exp
                ? Math.max(1, decoded.exp - nowSeconds)
                : DEFAULT_CACHE_FALLBACK_TTL_SECONDS;
            await cacheService.set(sessionCacheKey, authenticatedUser, remainingTtl);
        }

        request.curUser = authenticatedUser;
        request.log = request.log.child({
            userId: authenticatedUser.id,
            path: request.routeOptions?.url || request.url,
            url: request.url
        });
    } catch(error) {
        request.log.error(error, 'Authentication verification failed in authenticateUserMiddleware.');
        return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
    }
}