import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TIncidentIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeIncident, serializeTimeline } from '../helpers/incidentSerializerHelper.js';
import { TIncidentDetailResponse } from '../incident.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';

export const getIncidentHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const incident = await authRepo.getIncidentById(incidentId);
        if(!incident) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const timeline = await mongoRepo.getByIncidentId(incidentId);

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