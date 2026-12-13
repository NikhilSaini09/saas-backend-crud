import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { incidentService } from '../../../service/IncidentService.js';
import { StatusEnum, TIncidentIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeIncident } from '../helpers/incidentSerializerHelper.js';
import { TIncidentResponse, TUpdateIncidentBody } from '../incident.types.js';

export const updateIncidentHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;
        const body = request.body as TUpdateIncidentBody;
        const incident = await incidentService.updateIncident(incidentId, request.curUser!, body);

        const response: TIncidentResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                incident: serializeIncident(incident)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateIncidentHandler');
    }
};
