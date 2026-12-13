import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { incidentService } from '../../../service/IncidentService.js';
import { StatusEnum, TIncidentIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeTimeline } from '../helpers/incidentSerializerHelper.js';
import { TTimelineResponse } from '../incident.types.js';

export const listTimelinesHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;
        const timeline = await incidentService.listTimeline(incidentId);

        const response: TTimelineResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                timeline: serializeTimeline(timeline)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listTimelinesHandler');
    }
};
