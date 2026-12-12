import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { appLogger } from '../../../logger.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import {
    unauthorizedErrorResponse,
    unexpectedInternalServerErrorResponse
} from '../../../middleware/commonResponses.js';
import { StatusEnum } from '../../../types/common.js';
import { TLoginBody } from '../auth.types.js';
import {
    generateOpaqueRefreshToken,
    issueEncryptedAccessToken,
    toSafeUser
} from '../tokenHelper.js';

const loginLogger = appLogger.child({
    logPrefix: 'loginHandler'
});

export const loginHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { email, password } = request.body as TLoginBody;
        const authRepo = AuthRepoProvider.getAuthRepo();

        const user = await authRepo.getUserWithPasswordByEmail(email);
        if(!user || !user.isActive || !user.passwordHash) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const isValidPassword = await request.server.verifyPassword(password, user.passwordHash);
        if(!isValidPassword) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const { rawRefreshToken, refreshTokenExpiresAt } = generateOpaqueRefreshToken();
        const refreshTokenHash = request.server.hashToken(rawRefreshToken);

        const sessionId = await authRepo.createRefreshToken({
            userId: user.id,
            tokenHash: refreshTokenHash,
            expiresAt: refreshTokenExpiresAt
        });

        const safeUser = toSafeUser(user);
        const { accessToken, accessTokenExpiresAt } = await issueEncryptedAccessToken(
            request.server,
            safeUser,
            sessionId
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
        loginLogger.error(error, 'Unexpected error occurred in loginHandler');
        return reply
            .status(httpConstants.HTTP_STATUS_INTERNAL_SERVER_ERROR)
            .send(unexpectedInternalServerErrorResponse);
    }
};
