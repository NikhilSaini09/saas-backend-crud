import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { TListUsersResponse } from '../admin.types.js';
import { buildPaginationMeta, handleRouteError, normalizePagination } from '../../../utils/common.js';
import { AdminRepoProvider } from '../../../data/factories/AdminRepoProvider.js';
import { StatusEnum, SystemRoleEnum, TPaginationQuery } from '../../../types/common.js';
import { toSafeUser } from '../../auth/helpers/tokenHelper.js';

export const listUsers = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TPaginationQuery;
        const { page, limit, skip } = normalizePagination(query.page, query.limit);

        const adminRepo = AdminRepoProvider.getAdminRepo();
        if(query.role) {
            if(query.role.trim().toLowerCase() === 'super-admin') query.role = SystemRoleEnum.SUPER_ADMIN;
            else query.role = SystemRoleEnum.USER;
        }
        const { items, total } = await adminRepo.listAllUsers(skip, limit, query.search, query.role as SystemRoleEnum | undefined, query.status);

        const response: TListUsersResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(toSafeUser),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listUsersHandler');
    }
};