import crypto from 'crypto';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { appLogger } from '../../../logger.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { cacheService } from '../../../infra/cache/CacheService.js';
import {
    unauthorizedErrorResponse,
    unexpectedInternalServerErrorResponse
} from '../../../middleware/commonResponses.js';
import { StatusEnum, SystemRoleEnum, TUser } from '../../../types/common.js';
import { TJwtPayload, TLoginBody } from '../auth.types.js';

const loginLogger = appLogger.child({
    logPrefix: 'loginHandler'
});

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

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

        const jwtPayload: TJwtPayload = {
            sub: user.id,
            email: user.email,
            systemRole: user.systemRole as SystemRoleEnum,
            jti: crypto.randomUUID()
        };

        const signedJwt = request.server.jwt.sign(jwtPayload, {
            expiresIn: SESSION_TTL_SECONDS
        });
        const encryptedToken = request.server.encryptSessionId(signedJwt);
        const tokenHash = request.server.hashToken(signedJwt);
        const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

        await authRepo.createRefreshToken({
            userId: user.id,
            tokenHash,
            expiresAt
        });

        const safeUser: TUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            systemRole: user.systemRole as SystemRoleEnum,
            isActive: user.isActive,
            createdAt: user.createdAt.toISOString(),
            updatedAt: user.updatedAt.toISOString()
        };

        await cacheService.set(`auth:session:${tokenHash}`, safeUser, SESSION_TTL_SECONDS);

        return reply.status(httpConstants.HTTP_STATUS_OK).send({
            status: StatusEnum.SUCCESS,
            result: {
                token: encryptedToken,
                expiresAt: expiresAt.toISOString(),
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
