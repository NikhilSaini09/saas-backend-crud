import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { incidentService } from '../../../service/IncidentService.js';
import { StatusEnum, TIncidentIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeTimeline } from '../helpers/incidentSerializerHelper.js';
import { TAddTimelineEntryBody, TTimelineResponse } from '../incident.types.js';

export const addTimelineEntryHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;
        const body = request.body as TAddTimelineEntryBody;
        const timeline = await incidentService.addTimelineEntry(incidentId, request.curUser!, body);

        const response: TTimelineResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                timeline: serializeTimeline(timeline)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'addTimelineEntryHandler');
    }
};
