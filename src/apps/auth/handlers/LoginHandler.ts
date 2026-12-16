import { FastifyRequest, FastifyReply } from 'fastify';
import { constants as httpConstants } from 'http2';
import { unauthorizedErrorResponse } from '../../../middleware/commonResponses.js';
import type { TAuthTokenResult, TLoginBody } from '../auth.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { StatusEnum } from '../../../types/common.js';
import { generateRefreshToken, issueEncryptedAccessToken, toSafeUser } from '../helpers/tokenHelper.js';
import { handleRouteError } from '../../../utils/common.js';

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

        const { rawRefreshToken, refreshTokenExpiresAt } = generateRefreshToken();
        const tokenHash = request.server.hashToken(rawRefreshToken);

        const sessionId = await authRepo.createRefreshToken({
            userId: user.id,
            tokenHash,
            expiresAt: refreshTokenExpiresAt
        });

        const curUser = toSafeUser(user);
        const { accessToken, accessTokenExpiresAt } = await issueEncryptedAccessToken(request.server, curUser, sessionId);
        request.curUser = curUser;

        const response: TAuthTokenResult = {
            status: StatusEnum.SUCCESS,
            result: {
                accessToken,
                accessTokenExpiresAt,
                refreshToken: rawRefreshToken,
                refreshTokenExpiresAt: refreshTokenExpiresAt.toISOString(),
                user: curUser
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'loginHandler');
    }
};