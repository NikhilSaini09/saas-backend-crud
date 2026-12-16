import { constants as httpConstants } from 'http2';
import { FastifyReply, FastifyRequest } from 'fastify';
import { TUser } from '../types/common.js';
import { unauthorizedErrorResponse } from './commonResponses.js';
import { AuthRepoProvider } from '../data/factories/AuthRepoProvider.js';
import { TJwtPayload } from '../plugin/index.js';
import { cacheService } from '../infra/cache/CacheService.js';
import { ACCESS_TOKEN_TTL_SECONDS } from '../types/constants.js';
import { toSafeUser } from '../apps/auth/helpers/tokenHelper.js';
import { getAuthUserCacheKey, getRevokedSessionCacheKey } from '../utils/cache.js';

export async function authenticateUserMiddleware(request: FastifyRequest, reply: FastifyReply) {
    try {
        const authHeader = request.headers['authorization'];
        if(!authHeader || !authHeader.startsWith('Bearer ')) {
            request.log.error('Authorization Bearer header missing.');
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

        const isRevokedSession = await cacheService.get<boolean>(getRevokedSessionCacheKey(decoded.sid));
        if(isRevokedSession) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const userCacheKey = getAuthUserCacheKey(decoded.sub);
        let authUser = await cacheService.get<TUser>(userCacheKey);

        if(authUser) {
            if(!authUser.isActive || authUser.id !== decoded.sub) {
                await cacheService.delete(userCacheKey);
                return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
            }
        } else {
            const authRepo = AuthRepoProvider.getAuthRepo();
            const dbUser = await authRepo.getActiveUserAndSession(decoded.sub, decoded.sid);
            if(!dbUser || !dbUser.id || !dbUser.isActive) {
                return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
            }

            authUser = toSafeUser(dbUser);

            const nowSeconds = Math.floor(Date.now() / 1000);
            const remTtl = decoded.exp ? Math.max(1, decoded.exp - nowSeconds) : ACCESS_TOKEN_TTL_SECONDS;
            await cacheService.set(userCacheKey, authUser, remTtl);
        }
        
        request.curUser = authUser;
        request.log = request.log.child({ userId: authUser.id, path: request.routeOptions?.url || request.url, url: request.url });
    } catch(error) {
        request.log.error(error, 'Unexpected error occurred in authenticate user middleware.');
        return reply.status(401).send(unauthorizedErrorResponse);
    }
};