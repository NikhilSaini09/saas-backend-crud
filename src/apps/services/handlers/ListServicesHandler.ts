import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { serviceCatalogService } from '../../../service/ServiceCatalogService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { buildPaginationMeta } from '../../../utils/paginationUtil.js';
import { serializeService } from '../helpers/serviceSerializerHelper.js';
import { TListServicesQuery, TListServicesResponse } from '../service.types.js';

export const listServicesHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TListServicesQuery;
        const { items, page, limit, total } = await serviceCatalogService.listServicesByOrg(
            query.orgId,
            query.page,
            query.limit
        );

        const response: TListServicesResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(serializeService),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listServicesHandler');
    }
};
