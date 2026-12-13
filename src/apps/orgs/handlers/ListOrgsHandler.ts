import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { orgService } from '../../../service/OrgService.js';
import { StatusEnum, TPaginationQuery } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { buildPaginationMeta } from '../../../utils/paginationUtil.js';
import { serializeOrg } from '../helpers/orgSerializerHelper.js';
import { TListOrgsResponse } from '../org.types.js';

export const listOrgsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TPaginationQuery;
        const { items, page, limit, total } = await orgService.listOrganisations(
            request.curUser!,
            query.page,
            query.limit
        );

        const response: TListOrgsResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(serializeOrg),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listOrgsHandler');
    }
};
