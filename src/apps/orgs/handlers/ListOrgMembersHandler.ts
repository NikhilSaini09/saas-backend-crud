import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { orgService } from '../../../service/OrgService.js';
import { StatusEnum, TOrgIdParam, TPaginationQuery } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { buildPaginationMeta } from '../../../utils/paginationUtil.js';
import { serializeOrgMember } from '../helpers/orgSerializerHelper.js';
import { TListOrgMembersResponse } from '../org.types.js';

export const listOrgMembersHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const query = request.query as TPaginationQuery;
        const { items, page, limit, total } = await orgService.listMembers(orgId, query.page, query.limit);

        const response: TListOrgMembersResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(serializeOrgMember),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listOrgMembersHandler');
    }
};
