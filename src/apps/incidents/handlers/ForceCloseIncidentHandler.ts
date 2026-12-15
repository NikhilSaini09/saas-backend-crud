import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, IncidentEventTypeEnum, StatusEnum, TIncidentIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeIncident } from '../helpers/incidentSerializerHelper.js';
import { TIncidentActionBody, TIncidentResponse } from '../incident.types.js';
import { IncidentStatus } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { cacheService } from '../../../infra/cache/CacheService.js';
import { getReportSummaryCacheKey } from '../../../utils/cache.js';

export const forceCloseIncidentHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;
        const { message } = (request.body || {}) as TIncidentActionBody;
        if(!request.curUser) {
            throw new AppError('Authorization failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existing = await authRepo.getIncidentById(incidentId);
        if(!existing) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        if(existing.status === IncidentStatus.RESOLVED) {
            throw new AppError('Incident is already resolved', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
        }

        const now = new Date();
        const incident = await authRepo.updateIncident(incidentId, {
            status: IncidentStatus.RESOLVED,
            acknowledgedAt: existing.acknowledgedAt ?? now,
            resolvedAt: now
        });
        if(!incident) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        await mongoRepo.appendEntry(incidentId, existing.orgId, {
            type: IncidentEventTypeEnum.STATUS_CHANGE,
            actorUserId: request.curUser.id,
            message: message?.trim()
                ? `Force-closed by ${request.curUser.email}: ${message.trim()}`
                : `Force-closed by ${request.curUser.email}.`,
            metadata: { forceClosed: true, previousStatus: existing.status }
        });

        await Promise.all([
            cacheService.delete(getReportSummaryCacheKey(existing.orgId)),
            cacheService.delete(getReportSummaryCacheKey(null))
        ]);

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