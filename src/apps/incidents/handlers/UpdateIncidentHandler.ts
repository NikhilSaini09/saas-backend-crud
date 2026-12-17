import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, IncidentEventTypeEnum, StatusEnum, TIncidentIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeIncident } from '../helpers/incidentSerializerHelper.js';
import { TIncidentResponse, TUpdateIncidentBody } from '../incident.types.js';
import { IncidentStatus, Severity } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { invalidateReportSummaryCaches } from '../../../utils/cache.js';

export const updateIncidentHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { incidentId } = request.params as TIncidentIdParam;
        const { title, severity, status, assigneeId } = request.body as TUpdateIncidentBody;
        if(!request.curUser) {
            throw new AppError('Authorization failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existing = await authRepo.getIncidentById(incidentId);
        if(!existing) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        if(assigneeId) {
            const member = await authRepo.getOrgMember(existing.orgId, assigneeId);
            if(!member || !member.user.isActive) {
                throw new AppError(
                    'Incident assignee must be an active member of this organisation',
                    httpConstants.HTTP_STATUS_BAD_REQUEST,
                    ErrorCodeEnum.BAD_REQUEST
                );
            }
        }

        const now = new Date();
        const nextStatus = status as IncidentStatus | undefined;
        const updatePayload: {
            title?: string;
            severity?: Severity;
            status?: IncidentStatus;
            assigneeId?: string | null;
            acknowledgedAt?: Date | null;
            resolvedAt?: Date | null;
        } = {
            ...(title !== undefined ? { title: title.trim() } : {}),
            ...(severity !== undefined ? { severity: severity as Severity } : {}),
            ...(assigneeId !== undefined ? { assigneeId: assigneeId } : {}),
            ...(nextStatus ? { status: nextStatus } : {})
        };

        if(nextStatus === IncidentStatus.ACKNOWLEDGED && !existing.acknowledgedAt) {
            updatePayload.acknowledgedAt = now;
        }
        if(nextStatus === IncidentStatus.RESOLVED) {
            updatePayload.acknowledgedAt = existing.acknowledgedAt ?? now;
            updatePayload.resolvedAt = existing.resolvedAt ?? now;
        } else if(nextStatus && existing.status === IncidentStatus.RESOLVED) {
            updatePayload.resolvedAt = null;
        }

        const incident = await authRepo.updateIncident(incidentId, updatePayload);
        if(!incident) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const statusChanged = Boolean(nextStatus && nextStatus !== existing.status);
        const severityChanged = severity !== undefined && severity !== existing.severity;

        if(statusChanged) {
            const mongoDb = MongoDbRepoProvider.getMongoDbRepo();
            await mongoDb.appendEntry(incidentId, existing.orgId, {
                type: IncidentEventTypeEnum.STATUS_CHANGE,
                actorUserId: request.curUser.id,
                message: `Status changed from ${existing.status} to ${nextStatus} by ${request.curUser.email}.`,
                metadata: { fromStatus: existing.status, toStatus: nextStatus }
            });
        }
        
        if(statusChanged || severityChanged) {
            await invalidateReportSummaryCaches(existing.orgId);
        }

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