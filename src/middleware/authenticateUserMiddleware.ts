import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { TUser } from '../types/common.js';
import { unauthorizedErrorResponse } from './commonResponses.js';
import { AuthRepoProvider } from '../data/factories/AuthRepoProvider.js';
import { cacheService } from '../infra/cache/CacheService.js';
import { TJwtPayload } from '../apps/auth/auth.types.js';
import { ACCESS_TOKEN_TTL_SECONDS, toSafeUser } from '../apps/auth/tokenHelper.js';

export async function authenticateUserMiddleware(request: FastifyRequest, reply: FastifyReply) {
    try {
        const authHeader = request.headers['authorization'];

        if(!authHeader || !authHeader.startsWith('Bearer ')) {
            request.log.warn('Authorization Bearer header missing.');
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const encryptedAccessToken = authHeader.slice('Bearer '.length).trim();
        if(!encryptedAccessToken) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const signedJwt = request.server.decryptSessionToken(encryptedAccessToken);
        const decoded = request.server.jwt.verify<TJwtPayload>(signedJwt);

        if(!decoded.sub || !decoded.sid) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const isRevokedSession = await cacheService.get<boolean>(`auth:revoked_sid:${decoded.sid}`);
        if(isRevokedSession) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const userCacheKey = `auth:user:${decoded.sub}`;
        let authenticatedUser = await cacheService.get<TUser>(userCacheKey);

        if(authenticatedUser) {
            if(!authenticatedUser.isActive || authenticatedUser.id !== decoded.sub) {
                await cacheService.delete(userCacheKey);
                return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
            }
        } else {
            const authRepo = AuthRepoProvider.getAuthRepo();
            const dbUser = await authRepo.getActiveUserAndSession(decoded.sub, decoded.sid);
            if(!dbUser || !dbUser.id || !dbUser.isActive) {
                return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
            }

            authenticatedUser = toSafeUser(dbUser);

            const nowSeconds = Math.floor(Date.now() / 1000);
            const remainingTtl = decoded.exp
                ? Math.max(1, decoded.exp - nowSeconds)
                : ACCESS_TOKEN_TTL_SECONDS;
            await cacheService.set(userCacheKey, authenticatedUser, remainingTtl);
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