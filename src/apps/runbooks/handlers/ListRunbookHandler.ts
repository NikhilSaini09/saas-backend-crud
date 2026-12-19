import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError, buildPaginationMeta, normalizePagination } from '../../../utils/common.js';
import { serializeRunbook } from '../helpers/runbookSerializerHelper.js';
import { TListRunbooksQuery, TListRunbooksResponse } from '../runbook.types.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';

export const listRunbooksHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TListRunbooksQuery;

        const { page, limit, skip } = normalizePagination(query.page, query.limit);

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const res = await mongoRepo.listRunbooks(
            query.orgId,
            query.serviceId,
            skip,
            limit
        );

        const response: TListRunbooksResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: res.items.map(serializeRunbook),
                meta: buildPaginationMeta(page, limit, res.total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listRunbooksHandler');
    }
};