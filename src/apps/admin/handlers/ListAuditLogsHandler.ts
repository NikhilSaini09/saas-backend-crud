import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { adminService } from '../../../service/AdminService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { buildPaginationMeta } from '../../../utils/paginationUtil.js';
import { TAuditLogsQuery, TListAuditLogsResponse } from '../admin.types.js';
import { serializeAuditLog } from '../helpers/adminSerializerHelper.js';

export const listAuditLogsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TAuditLogsQuery;
        const { items, page, limit, total } = await adminService.listAuditLogs(query);

        const response: TListAuditLogsResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(serializeAuditLog),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listAuditLogsHandler');
    }
};
