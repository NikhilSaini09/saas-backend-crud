import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { adminService } from '../../../service/AdminService.js';
import { StatusEnum, TPaginationQuery } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { buildPaginationMeta } from '../../../utils/paginationUtil.js';
import { TAdminListOrgsResponse } from '../admin.types.js';
import { serializeAdminOrg } from '../helpers/adminSerializerHelper.js';

export const adminListOrgsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TPaginationQuery;
        const { items, page, limit, total } = await adminService.listAllOrganisations(query.page, query.limit);

        const response: TAdminListOrgsResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(serializeAdminOrg),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'adminListOrgsHandler');
    }
};
