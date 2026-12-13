import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { incidentService } from '../../../service/IncidentService.js';
import { StatusEnum, TIncidentIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeIncident } from '../helpers/incidentSerializerHelper.js';
import { TIncidentActionBody, TIncidentResponse } from '../incident.types.js';

export const forceCloseIncidentHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;
        const body = (request.body || {}) as TIncidentActionBody;
        const incident = await incidentService.forceCloseIncident(incidentId, request.curUser!, body.message);

        const response: TIncidentResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                incident: serializeIncident(incident)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'forceCloseIncidentHandler');
    }
};
