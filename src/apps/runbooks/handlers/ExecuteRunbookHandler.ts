import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { serializeTimeline } from '../../incidents/helpers/incidentSerializerHelper.js';
import { runbookService } from '../../../service/RunbookService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeRunbook } from '../helpers/runbookSerializerHelper.js';
import {
    TExecuteRunbookBody,
    TExecuteRunbookResponse,
    TRunbookIdParam
} from '../runbook.types.js';

export const executeRunbookHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { runbookId } = request.params as TRunbookIdParam;
        const { incidentId, notes } = request.body as TExecuteRunbookBody;
        const { runbook, timeline } = await runbookService.executeRunbookOnIncident(
            runbookId,
            incidentId,
            request.curUser!,
            notes
        );

        const response: TExecuteRunbookResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                runbook: serializeRunbook(runbook),
                timeline: serializeTimeline(timeline)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'executeRunbookHandler');
    }
};
