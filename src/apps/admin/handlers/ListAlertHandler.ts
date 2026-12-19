import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError, buildPaginationMeta, normalizePagination } from '../../../utils/common.js';
import { TAlertsQuery, TListAlertsResponse } from '../admin.types.js';
import { serializeSuperAdminAlert } from '../helpers/adminSerializerHelper.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { TListSuperAdminAlertsFilter } from '../../../data/data.types.js';

export const listAlertsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TAlertsQuery;

        const { page, limit, skip } = normalizePagination(query.page, query.limit);
        const filter: TListSuperAdminAlertsFilter = {
            orgId: query.orgId,
            isRead: query.isRead,
            severity: query.severity,
            skip,
            limit
        };

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const { items, total } = await mongoRepo.listSuperAdminAlerts(filter);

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