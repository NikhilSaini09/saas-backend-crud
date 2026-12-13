import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { incidentService } from '../../../service/IncidentService.js';
import { StatusEnum, TIncidentIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeIncident, serializeTimeline } from '../helpers/incidentSerializerHelper.js';
import { TIncidentDetailResponse } from '../incident.types.js';

export const getIncidentHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;
        const { incident, timeline } = await incidentService.getIncidentWithTimeline(incidentId);

        const response: TIncidentDetailResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                incident: serializeIncident(incident),
                timeline: timeline ? serializeTimeline(timeline) : null
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'getIncidentHandler');
    }
};
