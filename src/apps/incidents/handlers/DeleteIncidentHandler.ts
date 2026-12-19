import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TIncidentIdParam, TSuccessMessageResult } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { invalidateIncidentCache, invalidateReportSummaryCaches } from '../../../utils/cache.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';

export const deleteIncidentHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const incident = await authRepo.getIncidentById(incidentId);
        if(!incident) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        await Promise.all([
            authRepo.deleteIncident(incidentId),
            mongoRepo.deleteByIncidentId(incidentId),
            invalidateIncidentCache(incidentId),
            invalidateReportSummaryCaches(incident.orgId)
        ]);

        const response: TSuccessMessageResult = {
            status: StatusEnum.SUCCESS,
            result: {
                message: 'Incident deleted successfully'
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'deleteIncidentHandler');
    }
};