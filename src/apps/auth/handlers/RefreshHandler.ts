import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { appLogger } from '../../../logger.js';
import { unauthorizedErrorResponse, unexpectedInternalServerErrorResponse } from '../../../middleware/commonResponses.js';
import { TAuthTokenResult, TRefreshBody } from '../auth.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { generateRefreshToken, issueEncryptedAccessToken, toSafeUser } from '../helpers/tokenHelper.js';
import { cacheService } from '../../../infra/cache/CacheService.js';
import { ACCESS_TOKEN_TTL_SECONDS } from '../../../types/constants.js';
import { StatusEnum } from '../../../types/common.js';

const refreshLogger = appLogger.child({
    logPrefix: 'refreshHandler'
});

export const refreshHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { email, refreshToken } = request.body as TRefreshBody;
        const authRepo = AuthRepoProvider.getAuthRepo();

        const oldTokenHash = request.server.hashToken(refreshToken);
        if(!authRepo.verifyEmailAndTokenHash(email, oldTokenHash)) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const { rawRefreshToken, refreshTokenExpiresAt } = generateRefreshToken();
        const newTokenHash = request.server.hashToken(rawRefreshToken);

        const rotated = await authRepo.rotateRefreshToken(oldTokenHash, newTokenHash, refreshTokenExpiresAt);
        if(!rotated) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        await cacheService.set(`auth:revoked_sid:${rotated.previousSessionId}`, true, ACCESS_TOKEN_TTL_SECONDS);

        const user = toSafeUser(rotated.user);
        const { accessToken, accessTokenExpiresAt } = await issueEncryptedAccessToken(request.server, user, rotated.newSessionId);

        const response: TAuthTokenResult = {
            status: StatusEnum.SUCCESS,
            result: {
                accessToken,
                accessTokenExpiresAt,
                refreshToken: rawRefreshToken,
                refreshTokenExpiresAt: refreshTokenExpiresAt.toISOString(),
                user
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        refreshLogger.error(error, 'Unexpected error occurred in refreshHandler.');
        return reply.status(httpConstants.HTTP_STATUS_INTERNAL_SERVER_ERROR).send(unexpectedInternalServerErrorResponse);
    }
};