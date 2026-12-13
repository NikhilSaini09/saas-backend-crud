import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { runbookService } from '../../../service/RunbookService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeRunbook } from '../helpers/runbookSerializerHelper.js';
import { TRunbookIdParam, TRunbookResponse } from '../runbook.types.js';

export const getRunbookHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { runbookId } = request.params as TRunbookIdParam;
        const runbook = await runbookService.getRunbookById(runbookId);

        const response: TRunbookResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                runbook: serializeRunbook(runbook)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'getRunbookHandler');
    }
};
