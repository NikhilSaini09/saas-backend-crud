import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { TAuthTokenResult, TRegisterBody } from '../auth.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { USERS_LIST_CACHE_KEY } from '../../../types/constants.js';
import { cacheService } from '../../../infra/cache/CacheService.js';
import { generateRefreshToken, issueEncryptedAccessToken, toSafeUser } from '../helpers/tokenHelper.js';

export const registerHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { name, email, password } = request.body as TRegisterBody;

        const authRepo = AuthRepoProvider.getAuthRepo();

        const existingUser = await authRepo.getUserByEmail(email);
        if(existingUser) {
            throw new AppError('User with this email already exists', httpConstants.HTTP_STATUS_CONFLICT, ErrorCodeEnum.CONFLICT);
        }

        const passwordHash = await request.server.hashPassword(password);
        const createdUser = await authRepo.createUser({ name, email, passwordHash });

        await cacheService.delete(USERS_LIST_CACHE_KEY);

        const { rawRefreshToken, refreshTokenExpiresAt } = generateRefreshToken();
        const tokenHash = request.server.hashToken(rawRefreshToken);
        const sessionId = await authRepo.createRefreshToken({
            userId: createdUser.id!,
            tokenHash,
            expiresAt: refreshTokenExpiresAt
        });

        const user = toSafeUser(createdUser);
        const { accessToken, accessTokenExpiresAt } = await issueEncryptedAccessToken(request.server, user, sessionId);
        request.curUser = user;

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

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'registerHandler');
    }
};