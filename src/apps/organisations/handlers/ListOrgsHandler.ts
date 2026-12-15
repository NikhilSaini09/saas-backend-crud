import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, SystemRoleEnum, TPaginationQuery } from '../../../types/common.js';
import { handleRouteError, buildPaginationMeta, normalizePagination, AppError } from '../../../utils/common.js';
import { serializeOrg } from '../helpers/orgSerializerHelper.js';
import { TListOrgsResponse } from '../org.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { AdminRepoProvider } from '../../../data/factories/AdminRepoProvider.js';

export const listOrgsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TPaginationQuery;
        if(!request.curUser) {
            throw new AppError('Authorization failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        const { page, limit, skip } = normalizePagination(query.page, query.limit);
        const authRepo = AuthRepoProvider.getAuthRepo();

        if(request.curUser.systemRole === SystemRoleEnum.SUPER_ADMIN) {
            const isSuperAdmin = await authRepo.isUserSuperAdmin(request.curUser.id);
            if(isSuperAdmin) {
                const adminRepo = AdminRepoProvider.getAdminRepo();
                const res = await adminRepo.listAllOrganisations(skip, limit);

                const response: TListOrgsResponse = {
                    status: StatusEnum.SUCCESS,
                    result: {
                        items: res.items.map(serializeOrg),
                        meta: buildPaginationMeta(page, limit, res.total)
                    }
                };

                return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
            }
        }

        const res = await authRepo.listOrganisationsForUser(request.curUser.id, skip, limit);

        const response: TListOrgsResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: res.items.map(serializeOrg),
                meta: buildPaginationMeta(page, limit, res.total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listOrgsHandler');
    }
};