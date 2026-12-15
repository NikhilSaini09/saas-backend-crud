import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { unauthorizedErrorResponse } from '../../../middleware/commonResponses.js';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { TMyProfileResult } from '../auth.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { toSafeUser } from '../helpers/tokenHelper.js';

export const myProfileHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const curUser = request.curUser;
        if(!curUser) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        const dbUser = await authRepo.getUserById(curUser.id);
        if(!dbUser) {
            throw new AppError('User not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.USER_NOT_FOUND);
        }

        const user = toSafeUser(dbUser);

        const response: TMyProfileResult = {
            status: StatusEnum.SUCCESS,
            result: { user }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'myProfileHandler');
    }
};