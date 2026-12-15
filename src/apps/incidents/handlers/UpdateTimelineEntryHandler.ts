import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError, isValidObjectId } from '../../../utils/common.js';
import { serializeTimeline } from '../helpers/incidentSerializerHelper.js';
import {
    TTimelineEntryParam,
    TTimelineResponse,
    TUpdateTimelineEntryBody
} from '../incident.types.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';

export const updateTimelineEntryHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId, entryId } = request.params as TTimelineEntryParam;
        const { message, metadata } = request.body as TUpdateTimelineEntryBody;
        
        if(!isValidObjectId(entryId)) {
            throw new AppError('Invalid timeline entryId', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        const incident = await authRepo.getIncidentById(incidentId);
        if(!incident) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const mongoDb = MongoDbRepoProvider.getMongoDbRepo();
        const timeline = await mongoDb.updateEntry(incidentId, entryId, {
            ...(message !== undefined ? { message: message.trim() } : {}),
            ...(metadata !== undefined ? { metadata: metadata } : {})
        });
        if(!timeline) {
            throw new AppError('Timeline entry not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const response: TTimelineResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                timeline: serializeTimeline(timeline)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateTimelineEntryHandler');
    }
};