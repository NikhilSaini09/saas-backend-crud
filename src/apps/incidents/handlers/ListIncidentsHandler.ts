import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { incidentService } from '../../../service/IncidentService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { buildPaginationMeta } from '../../../utils/paginationUtil.js';
import { serializeIncident } from '../helpers/incidentSerializerHelper.js';
import { TListIncidentsQuery, TListIncidentsResponse } from '../incident.types.js';

export const listIncidentsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TListIncidentsQuery;
        const { items, page, limit, total } = await incidentService.listIncidents(query);

        const response: TListIncidentsResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: items.map(serializeIncident),
                meta: buildPaginationMeta(page, limit, total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listIncidentsHandler');
    }
};
