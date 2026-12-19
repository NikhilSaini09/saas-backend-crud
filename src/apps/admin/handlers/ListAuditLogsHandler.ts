import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError, buildPaginationMeta, normalizePagination } from '../../../utils/common.js';
import { TAuditLogsQuery, TListAuditLogsResponse } from '../admin.types.js';
import { serializeAuditLog } from '../helpers/adminSerializerHelper.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { TListAuditLogsFilter } from '../../../data/data.types.js';

export const listAuditLogsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TAuditLogsQuery;

        const { page, limit, skip } = normalizePagination(query.page, query.limit);
        const filter: TListAuditLogsFilter = {
            orgId: query.orgId,
            userId: query.userId,
            method: query.method,
            responseStatusCode: query.responseStatusCode,
            skip,
            limit
        };

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const { items, total } = await mongoRepo.listAuditLogs(filter);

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