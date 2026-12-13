import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { unauthorizedErrorResponse } from '../../../middleware/commonResponses.js';
import { authService } from '../../../service/AuthService.js';
import { StatusEnum, TSuccessMessageResult } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';

export const logoutHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const user = request.curUser;
        const authHeader = request.headers.authorization || '';
        const encryptedAccessToken = authHeader.startsWith('Bearer ')
            ? authHeader.slice('Bearer '.length).trim()
            : '';

        if(!user || !encryptedAccessToken) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        await authService.logout(request.server, user.id, encryptedAccessToken);

        const response: TSuccessMessageResult = {
            status: StatusEnum.SUCCESS,
            result: {
                message: 'Logged out successfully'
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'logoutHandler');
    }
};
