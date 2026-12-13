import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { TAuditLogsQuery } from '../../admin/admin.types.js';
import { serializeAuditLog } from '../../admin/helpers/adminSerializerHelper.js';
import { orgService } from '../../../service/OrgService.js';
import { StatusEnum, TOrgIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { buildPaginationMeta } from '../../../utils/paginationUtil.js';
import { TListAuditLogsResponse } from '../org.types.js';

export const listOrgAuditLogsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const query = request.query as TAuditLogsQuery;

        const { items, page, limit, total } = await orgService.listOrgAuditLogs(orgId, query);
        const response: TListAuditLogsResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(serializeAuditLog),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listOrgAuditLogsHandler');
    }
};
