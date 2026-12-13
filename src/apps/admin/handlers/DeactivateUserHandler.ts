import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { toSafeUser } from '../../auth/helpers/tokenHelper.js';
import { adminService } from '../../../service/AdminService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import {
    TAdminUserActionResponse,
    TDeactivateUserBody,
    TUserIdParam
} from '../admin.types.js';

export const deactivateUserHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { userId } = request.params as TUserIdParam;
        const body = (request.body || {}) as TDeactivateUserBody;
        const nextActiveState = typeof body.isActive === 'boolean' ? body.isActive : false;

        const updated = await adminService.setUserActiveStatus(
            userId,
            request.curUser!.id,
            nextActiveState
        );

        const response: TAdminUserActionResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                user: toSafeUser(updated)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'deactivateUserHandler');
    }
};
