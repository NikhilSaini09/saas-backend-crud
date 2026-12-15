import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError, buildPaginationMeta, normalizePagination } from '../../../utils/common.js';
import { serializeService } from '../helpers/serviceSerializerHelper.js';
import { TListServicesQuery, TListServicesResponse } from '../service.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';

export const listServicesHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TListServicesQuery;

        const { page, limit, skip } = normalizePagination(query.page, query.limit);
        const authRepo = AuthRepoProvider.getAuthRepo();
        const res = await authRepo.listServicesByOrg(query.orgId, skip, limit);

        const response: TListServicesResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: res.items.map(serializeService),
                meta: buildPaginationMeta(page, limit, res.total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listServicesHandler');
    }
};