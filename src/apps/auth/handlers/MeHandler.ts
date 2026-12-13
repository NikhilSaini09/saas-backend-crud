import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { unauthorizedErrorResponse } from '../../../middleware/commonResponses.js';
import { authService } from '../../../service/AuthService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { TMeResult } from '../auth.types.js';

export const meHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const curUser = request.curUser;
        if(!curUser) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const user = await authService.getCurrentUser(curUser.id);

        const response: TMeResult = {
            status: StatusEnum.SUCCESS,
            result: { user }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'meHandler');
    }
};
