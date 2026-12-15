import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, IncidentEventTypeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError, slugify } from '../../../utils/common.js';
import { serializeIncident, serializeTimeline } from '../helpers/incidentSerializerHelper.js';
import { TCreateIncidentBody, TCreateIncidentResponse } from '../incident.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { Severity } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';
import { invalidateReportSummaryCaches } from '../../../utils/cache.js';

export const createIncidentHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId, serviceId, title, fingerprint, severity, assigneeId, source, rawPayload } = request.body as TCreateIncidentBody;
        if(!request.curUser) {
            throw new AppError('Authorization failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }
        
        const authRepo = AuthRepoProvider.getAuthRepo();
        const [org, service] = await Promise.all([
            authRepo.getOrganisationById(orgId),
            authRepo.getServiceById(serviceId)
        ]);

        if(!org) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        if(org.isSuspended) {
            throw new AppError('Organisation is suspended', httpConstants.HTTP_STATUS_FORBIDDEN, ErrorCodeEnum.ACCESS_DENIED);
        }
        if(!service || service.orgId !== orgId) {
            throw new AppError(
                'Service not found in this organisation',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }

        const now = new Date();
        const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();

        const monthlyCount = await authRepo.countMonthlyOrgIncidents(orgId, monthStart);
        if(monthlyCount >= org.monthlyAlertQuota) {
            throw new AppError(
                'Organisation monthly alert quota exceeded',
                httpConstants.HTTP_STATUS_TOO_MANY_REQUESTS,
                ErrorCodeEnum.QUOTA_EXCEEDED
            );
        }

        const nfingerprint = fingerprint?.trim() || `${service.slug}:${slugify(title) || 'alert'}`;
        const existingOpen = await authRepo.findOpenIncidentByFingerprint(service.id, nfingerprint);
        if(existingOpen) {
            const timeline = await mongoRepo.appendEntry(existingOpen.id, orgId, {
                type: IncidentEventTypeEnum.DEDUPLICATED,
                actorUserId: request.curUser.id,
                message: 'Duplicate alert payload collapsed into active incident.',
                metadata: {
                    fingerprint: nfingerprint,
                    source: source ?? 'API',
                    rawPayload: rawPayload ?? null
                }
            });

            const response: TCreateIncidentResponse = {
                status: StatusEnum.SUCCESS,
                result: {
                    deduplicated: true,
                    incident: serializeIncident(existingOpen),
                    timeline: serializeTimeline(timeline)
                }
            };

            return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
        }

        let nassigneeId: string | null = null;
        if(assigneeId) {
            const member = await authRepo.getOrgMember(orgId, assigneeId);
            if(!member || !member.user.isActive) {
                throw new AppError(
                    'Incident assignee must be an active member of this organisation',
                    httpConstants.HTTP_STATUS_BAD_REQUEST,
                    ErrorCodeEnum.BAD_REQUEST
                );
            }
            nassigneeId = assigneeId;
        } else {
            nassigneeId = await authRepo.findPrimaryOnCallUserId(service.id, now);
        }

        const incident = await authRepo.createIncident({
            orgId,
            serviceId: service.id,
            assigneeId: nassigneeId,
            fingerprint: nfingerprint,
            title: title.trim(),
            severity: severity as Severity | undefined
        });

        const timeline = await mongoRepo.appendEntry(incident.id, orgId, {
            type: IncidentEventTypeEnum.TRIGGERED,
            actorUserId: request.curUser.id,
            message: assigneeId
                ? `Incident triggered via ${source ?? 'API'} and assigned to ${assigneeId}.`
                : `Incident triggered via ${source ?? 'API'}.`,
            metadata: {
                fingerprint: nfingerprint,
                source: source ?? 'API',
                rawPayload: rawPayload ?? null
            }
        });

        await invalidateReportSummaryCaches(orgId);

        const response: TCreateIncidentResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                deduplicated: false,
                incident: serializeIncident(incident),
                timeline: serializeTimeline(timeline)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'createIncidentHandler');
    }
};