import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { TAuditLogsQuery } from '../../admin/admin.types.js';
import { serializeAuditLog } from '../../admin/helpers/adminSerializerHelper.js';
import { ErrorCodeEnum, StatusEnum, TOrgIdParam } from '../../../types/common.js';
import { handleRouteError, buildPaginationMeta, AppError, normalizePagination } from '../../../utils/common.js';
import { TListAuditLogsResponse } from '../org.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';

export const listOrgAuditLogsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const query = request.query as TAuditLogsQuery;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const org = await authRepo.getOrganisationById(orgId);
        if(!org) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        const { page, limit, skip } = normalizePagination(query.page, query.limit);
        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const res = await mongoRepo.listAuditLogs({
            orgId,
            userId: query.userId,
            method: query.method,
            responseStatusCode: query.responseStatusCode,
            skip,
            limit
        });
        
        const response: TListAuditLogsResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: res.items.map(serializeAuditLog),
                meta: buildPaginationMeta(page, limit, res.total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listOrgAuditLogsHandler');
    }
};