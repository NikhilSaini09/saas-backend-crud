import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { StatusEnum, TPaginationQuery } from '../../../types/common.js';
import { handleRouteError, buildPaginationMeta, normalizePagination } from '../../../utils/common.js';
import { TAdminListOrgsResponse } from '../admin.types.js';
import { serializeAdminOrg } from '../helpers/adminSerializerHelper.js';
import { AdminRepoProvider } from '../../../data/factories/AdminRepoProvider.js';

export const adminListOrgsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TPaginationQuery;

        const { page, limit, skip } = normalizePagination(query.page, query.limit);
        const adminRepo = AdminRepoProvider.getAdminRepo();
        const { items, total } = await adminRepo.listAllOrganisations(skip, limit);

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