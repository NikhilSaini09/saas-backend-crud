import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { unauthorizedErrorResponse } from '../../../middleware/commonResponses.js';
import { ErrorCodeEnum, StatusEnum, TSuccessMessageResult } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { TJwtPayload } from '../../../plugin/index.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { ACCESS_TOKEN_TTL_SECONDS } from '../../../types/constants.js';
import { getAuthUserCacheKey, getRevokedSessionCacheKey } from '../../../utils/cache.js';
import { cacheService } from '../../../infra/cache/CacheService.js';

export const logoutHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const user = request.curUser;
        const authHeader = request.headers.authorization || '';
        const encryptedAccessToken = authHeader.startsWith('Bearer ')
            ? authHeader.slice('Bearer '.length).trim()
            : '';

        if(!user || !encryptedAccessToken) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const signedJwt = request.server.decryptSessionToken(encryptedAccessToken);
        const decoded = request.server.jwt.verify<TJwtPayload>(signedJwt);

        if(!decoded.sub || !decoded.sid || decoded.sub !== user.id) {
            throw new AppError('Authentication failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        await authRepo.revokeRefreshToken(user.id, decoded.sid);

        const nowSeconds = Math.floor(Date.now() / 1000);
        const remainingTtl = decoded.exp ? Math.max(1, decoded.exp - nowSeconds) : ACCESS_TOKEN_TTL_SECONDS;

        await Promise.all([
            cacheService.set(getRevokedSessionCacheKey(decoded.sid), true, remainingTtl),
            cacheService.delete(getAuthUserCacheKey(user.id))
        ]);

        const response: TSuccessMessageResult = {
            status: StatusEnum.SUCCESS,
            result: {
                message: 'Logged out successfully'
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'logoutHandler');
    }
};