import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { adminService } from '../../../service/AdminService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import {
    TAlertActionResponse,
    TAlertIdParam,
    TMarkAlertReadBody
} from '../admin.types.js';
import { serializeSuperAdminAlert } from '../helpers/adminSerializerHelper.js';

export const markAlertReadHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { alertId } = request.params as TAlertIdParam;
        const body = (request.body || {}) as TMarkAlertReadBody;
        const isRead = typeof body.isRead === 'boolean' ? body.isRead : true;

        const alert = await adminService.markAlertRead(alertId, isRead);
        const response: TAlertActionResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                alert: serializeSuperAdminAlert(alert)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'markAlertReadHandler');
    }
};
