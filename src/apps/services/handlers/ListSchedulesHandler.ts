import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { serviceCatalogService } from '../../../service/ServiceCatalogService.js';
import { StatusEnum, TPaginationQuery, TServiceIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { buildPaginationMeta } from '../../../utils/paginationUtil.js';
import { serializeSchedule } from '../helpers/serviceSerializerHelper.js';
import { TListSchedulesResponse } from '../service.types.js';

export const listSchedulesHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId } = request.params as TServiceIdParam;
        const query = request.query as TPaginationQuery;
        const { items, page, limit, total } = await serviceCatalogService.listSchedules(
            serviceId,
            query.page,
            query.limit
        );

        const response: TListSchedulesResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(serializeSchedule),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listSchedulesHandler');
    }
};
