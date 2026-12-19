import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TIncidentIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeTimeline } from '../helpers/incidentSerializerHelper.js';
import { TTimelineResponse } from '../incident.types.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';

export const listTimelinesHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const incident = await authRepo.getIncidentById(incidentId);
        if(!incident) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        
        const mongoDb = MongoDbRepoProvider.getMongoDbRepo();
        let timeline = await mongoDb.getByIncidentId(incidentId);
        if(!timeline) {
            timeline = {
                _id: '',
                incidentId: incident.id,
                orgId: incident.orgId,
                entries: [],
                createdAt: incident.triggeredAt,
                updatedAt: incident.triggeredAt
            };
        }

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