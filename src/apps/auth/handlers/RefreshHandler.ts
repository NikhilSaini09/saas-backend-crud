import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { appLogger } from '../../../logger.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { cacheService } from '../../../infra/cache/CacheService.js';
import {
    unauthorizedErrorResponse,
    unexpectedInternalServerErrorResponse
} from '../../../middleware/commonResponses.js';
import { StatusEnum } from '../../../types/common.js';
import { TRefreshBody } from '../auth.types.js';
import {
    ACCESS_TOKEN_TTL_SECONDS,
    generateOpaqueRefreshToken,
    issueEncryptedAccessToken,
    toSafeUser
} from '../tokenHelper.js';

const refreshLogger = appLogger.child({
    logPrefix: 'refreshHandler'
});

export const refreshHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { refreshToken } = request.body as TRefreshBody;
        const authRepo = AuthRepoProvider.getAuthRepo();

        const oldTokenHash = request.server.hashToken(refreshToken);
        const { rawRefreshToken, refreshTokenExpiresAt } = generateOpaqueRefreshToken();
        const newTokenHash = request.server.hashToken(rawRefreshToken);

        const rotated = await authRepo.rotateRefreshToken(
            oldTokenHash,
            newTokenHash,
            refreshTokenExpiresAt
        );

        if(!rotated) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        await cacheService.set(
            `auth:revoked_sid:${rotated.previousSessionId}`,
            true,
            ACCESS_TOKEN_TTL_SECONDS
        );

        const safeUser = toSafeUser(rotated.user);
        const { accessToken, accessTokenExpiresAt } = await issueEncryptedAccessToken(
            request.server,
            safeUser,
            rotated.newSessionId
        );

        return reply.status(httpConstants.HTTP_STATUS_OK).send({
            status: StatusEnum.SUCCESS,
            result: {
                accessToken,
                accessTokenExpiresAt,
                refreshToken: rawRefreshToken,
                refreshTokenExpiresAt: refreshTokenExpiresAt.toISOString(),
                user: safeUser
            }
        });
    } catch(error) {
        refreshLogger.error(error, 'Unexpected error occurred in refreshHandler');
        return reply
            .status(httpConstants.HTTP_STATUS_INTERNAL_SERVER_ERROR)
            .send(unexpectedInternalServerErrorResponse);
    }
};
