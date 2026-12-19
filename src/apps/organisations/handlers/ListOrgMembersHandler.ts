import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TOrgIdParam, TPaginationQuery } from '../../../types/common.js';
import { handleRouteError, buildPaginationMeta, normalizePagination, AppError } from '../../../utils/common.js';
import { serializeOrgMember } from '../helpers/orgSerializerHelper.js';
import { TListOrgMembersResponse } from '../org.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';

export const listOrgMembersHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const query = request.query as TPaginationQuery;
        
        const authRepo = AuthRepoProvider.getAuthRepo();
        const org = await authRepo.getOrganisationById(orgId);
        if(!org) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        const { page, limit, skip } = normalizePagination(query.page, query.limit);
        const res = await authRepo.listOrgMembers(orgId, skip, limit);

        const response: TListOrgMembersResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: res.items.map(serializeOrgMember),
                meta: buildPaginationMeta(page, limit, res.total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listOrgMembersHandler');
    }
};