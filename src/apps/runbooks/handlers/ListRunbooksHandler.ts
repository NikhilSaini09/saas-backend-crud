import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { runbookService } from '../../../service/RunbookService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { buildPaginationMeta } from '../../../utils/paginationUtil.js';
import { serializeRunbook } from '../helpers/runbookSerializerHelper.js';
import { TListRunbooksQuery, TListRunbooksResponse } from '../runbook.types.js';

export const listRunbooksHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TListRunbooksQuery;
        const { items, page, limit, total } = await runbookService.listRunbooks(query);

        const response: TListRunbooksResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(serializeRunbook),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listRunbooksHandler');
    }
};
