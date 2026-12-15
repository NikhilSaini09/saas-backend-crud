import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError, buildPaginationMeta, normalizePagination } from '../../../utils/common.js';
import { serializeIncident } from '../helpers/incidentSerializerHelper.js';
import { TListIncidentsQuery, TListIncidentsResponse } from '../incident.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { IncidentStatus, Severity } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';

export const listIncidentsHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TListIncidentsQuery;

        const { page, limit, skip } = normalizePagination(query.page, query.limit);
        const authRepo = AuthRepoProvider.getAuthRepo();
        const res = await authRepo.listIncidents({
            orgId: query.orgId,
            serviceId: query.serviceId,
            status: query.status as IncidentStatus | undefined,
            severity: query.severity as Severity | undefined,
            assigneeId: query.assigneeId,
            skip,
            limit
        });

        const response: TListIncidentsResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                items: res.items.map(serializeIncident),
                meta: buildPaginationMeta(page, limit, res.total)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listIncidentsHandler');
    }
};