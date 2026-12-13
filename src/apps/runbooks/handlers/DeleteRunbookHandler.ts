import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { runbookService } from '../../../service/RunbookService.js';
import { StatusEnum, TSuccessMessageResult } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { TRunbookIdParam } from '../runbook.types.js';

export const deleteRunbookHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { runbookId } = request.params as TRunbookIdParam;
        await runbookService.deleteRunbook(runbookId);

        const response: TSuccessMessageResult = {
            status: StatusEnum.SUCCESS,
            result: {
                message: 'Runbook deleted successfully'
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'deleteRunbookHandler');
    }
};
