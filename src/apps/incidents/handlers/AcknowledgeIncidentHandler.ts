import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, IncidentEventTypeEnum, StatusEnum, TIncidentIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeIncident } from '../helpers/incidentSerializerHelper.js';
import { TIncidentResponse } from '../incident.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { IncidentStatus } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { getReportSummaryCacheKey } from '../../../utils/cache.js';
import { cacheService } from '../../../infra/cache/CacheService.js';

export const acknowledgeIncidentHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existing = await authRepo.getIncidentById(incidentId);
        if(!existing) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        
        if(existing.status === IncidentStatus.RESOLVED) {
            throw new AppError('Resolved incident cannot be acknowledged', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
        }

        const now = new Date();
        const updated = await authRepo.updateIncident(incidentId, {
            status: IncidentStatus.ACKNOWLEDGED,
            acknowledgedAt: existing.acknowledgedAt ?? now,
            assigneeId: existing.assigneeId ?? request.curUser!.id
        });
        if(!updated) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        await mongoRepo.appendEntry(incidentId, existing.orgId, {
            type: IncidentEventTypeEnum.ACKNOWLEDGED,
            actorUserId: request.curUser!.id,
            message: `Acknowledged by ${request.curUser!.name} (${request.curUser!.email}).`,
            metadata: null
        });

        await Promise.all([
            cacheService.delete(getReportSummaryCacheKey(existing.orgId)),
            cacheService.delete(getReportSummaryCacheKey(null))
        ]);

        const response: TIncidentResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                incident: serializeIncident(updated)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'acknowledgeIncidentHandler');
    }
};