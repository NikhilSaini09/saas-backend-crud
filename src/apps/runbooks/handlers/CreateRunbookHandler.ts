import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { runbookService } from '../../../service/RunbookService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeRunbook } from '../helpers/runbookSerializerHelper.js';
import { TCreateRunbookBody, TRunbookResponse } from '../runbook.types.js';

export const createRunbookHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const body = request.body as TCreateRunbookBody;
        const runbook = await runbookService.createRunbook(body.orgId, body);

        const response: TRunbookResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                runbook: serializeRunbook(runbook)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'createRunbookHandler');
    }
};
