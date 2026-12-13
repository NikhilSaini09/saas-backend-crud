import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { adminService } from '../../../service/AdminService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { buildPaginationMeta } from '../../../utils/paginationUtil.js';
import { TAlertsQuery, TListAlertsResponse } from '../admin.types.js';
import { serializeSuperAdminAlert } from '../helpers/adminSerializerHelper.js';

export const listAlertsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TAlertsQuery;
        const { items, page, limit, total } = await adminService.listSuperAdminAlerts(query);

        const response: TListAlertsResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(serializeSuperAdminAlert),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listAlertsHandler');
    }
};
