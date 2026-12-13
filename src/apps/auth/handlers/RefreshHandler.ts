import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { authService } from '../../../service/AuthService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import type { TAuthTokenResult, TRefreshBody } from '../auth.types.js';

export const refreshHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const body = request.body as TRefreshBody;
        const result = await authService.refreshSession(request.server, body);

        const response: TAuthTokenResult = {
            status: StatusEnum.SUCCESS,
            result
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'refreshHandler');
    }
};