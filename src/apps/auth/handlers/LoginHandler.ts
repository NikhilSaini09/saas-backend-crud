import { FastifyRequest, FastifyReply } from 'fastify';
import { constants as httpConstants } from 'http2';
import { authService } from '../../../service/AuthService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import type { TAuthTokenResult, TLoginBody } from '../auth.types.js';

export const loginHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const body = request.body as TLoginBody;
        const result = await authService.login(request.server, body);

        const response: TAuthTokenResult = {
            status: StatusEnum.SUCCESS,
            result
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'loginHandler');
    }
};