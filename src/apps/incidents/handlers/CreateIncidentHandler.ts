import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { incidentService } from '../../../service/IncidentService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeIncident, serializeTimeline } from '../helpers/incidentSerializerHelper.js';
import { TCreateIncidentBody, TCreateIncidentResponse } from '../incident.types.js';

export const createIncidentHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const body = request.body as TCreateIncidentBody;
        const result = await incidentService.triggerOrCreateIncident(body.orgId, request.curUser!, body);

        const response: TCreateIncidentResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                deduplicated: result.deduplicated,
                incident: serializeIncident(result.incident),
                timeline: serializeTimeline(result.timeline)
            }
        };

        const statusCode = result.deduplicated
            ? httpConstants.HTTP_STATUS_OK
            : httpConstants.HTTP_STATUS_CREATED;

        return reply.status(statusCode).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'createIncidentHandler');
    }
};
