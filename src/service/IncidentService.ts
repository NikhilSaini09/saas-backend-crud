import { constants as httpConstants } from 'http2';
import { IncidentRepoProvider } from '../data/factories/IncidentRepoProvider.js';
import { OrgRepoProvider } from '../data/factories/OrgRepoProvider.js';
import { ServiceRepoProvider } from '../data/factories/ServiceRepoProvider.js';
import { TimelineRepoProvider } from '../data/factories/TimelineRepoProvider.js';
import {
    TPaginatedResult,
    TPrismaIncident,
    TTimelineRecord
} from '../data/data.types.js';
import { IncidentStatus, Severity } from '../data/models/prisma/generated/prisma-client-auth/index.js';
import { cacheService } from '../infra/cache/CacheService.js';
import {
    ErrorCodeEnum,
    IncidentEventTypeEnum,
    IncidentStatusEnum,
    SeverityEnum,
    TUser
} from '../types/common.js';
import { getReportSummaryCacheKey, invalidateIncidentCache } from '../utils/cacheUtil.js';
import { AppError } from '../utils/errorUtil.js';
import { normalizePagination } from '../utils/paginationUtil.js';
import { isValidObjectId, slugify } from '../utils/slugUtil.js';

export class IncidentService {
    private async invalidateReports(orgId: number): Promise<void> {
        await Promise.all([
            cacheService.delete(getReportSummaryCacheKey(orgId)),
            cacheService.delete(getReportSummaryCacheKey(null))
        ]);
    }

    private async assertValidAssignee(orgId: number, assigneeId: string): Promise<void> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const member = await orgRepo.getOrgMember(orgId, assigneeId);
        if(!member || !member.user.isActive) {
            throw new AppError(
                'Incident assignee must be an active member of this organisation',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }
    }

    async triggerOrCreateIncident(
        orgId: number,
        actorUser: TUser,
        input: {
            serviceId: number;
            title: string;
            fingerprint?: string;
            severity?: SeverityEnum;
            assigneeId?: string | null;
            source?: string;
            rawPayload?: unknown;
        }
    ): Promise<{ incident: TPrismaIncident; deduplicated: boolean; timeline: TTimelineRecord }> {
        const [org, service] = await Promise.all([
            OrgRepoProvider.getOrgRepo().getOrganisationById(orgId),
            ServiceRepoProvider.getServiceRepo().getServiceById(input.serviceId)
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
        const incidentRepo = IncidentRepoProvider.getIncidentRepo();
        const timelineRepo = TimelineRepoProvider.getTimelineRepo();

        const monthlyCount = await incidentRepo.countMonthlyOrgIncidents(orgId, monthStart);
        if(monthlyCount >= org.monthlyAlertQuota) {
            throw new AppError(
                'Organisation monthly alert quota exceeded',
                httpConstants.HTTP_STATUS_TOO_MANY_REQUESTS,
                ErrorCodeEnum.QUOTA_EXCEEDED
            );
        }

        const fingerprint = input.fingerprint?.trim() || `${service.slug}:${slugify(input.title) || 'alert'}`;
        const existingOpen = await incidentRepo.findOpenIncidentByFingerprint(service.id, fingerprint);
        if(existingOpen) {
            const timeline = await timelineRepo.appendEntry(existingOpen.id, orgId, {
                type: IncidentEventTypeEnum.DEDUPLICATED,
                actorUserId: actorUser.id,
                message: 'Duplicate alert payload collapsed into active incident.',
                metadata: {
                    fingerprint,
                    source: input.source ?? 'API',
                    rawPayload: input.rawPayload ?? null
                }
            });

            return { incident: existingOpen, deduplicated: true, timeline };
        }

        let assigneeId: string | null = null;
        if(input.assigneeId) {
            await this.assertValidAssignee(orgId, input.assigneeId);
            assigneeId = input.assigneeId;
        } else {
            assigneeId = await incidentRepo.findPrimaryOnCallUserId(service.id, now);
        }

        const incident = await incidentRepo.createIncident({
            orgId,
            serviceId: service.id,
            assigneeId,
            fingerprint,
            title: input.title.trim(),
            severity: input.severity as Severity | undefined
        });

        const timeline = await timelineRepo.appendEntry(incident.id, orgId, {
            type: IncidentEventTypeEnum.TRIGGERED,
            actorUserId: actorUser.id,
            message: assigneeId
                ? `Incident triggered via ${input.source ?? 'API'} and assigned to ${assigneeId}.`
                : `Incident triggered via ${input.source ?? 'API'}.`,
            metadata: {
                fingerprint,
                source: input.source ?? 'API',
                rawPayload: input.rawPayload ?? null
            }
        });

        await this.invalidateReports(orgId);
        return { incident, deduplicated: false, timeline };
    }

    async listIncidents(input: {
        orgId: number;
        serviceId?: number;
        status?: IncidentStatusEnum;
        severity?: SeverityEnum;
        assigneeId?: string;
        page?: number;
        limit?: number;
    }): Promise<TPaginatedResult<TPrismaIncident> & { page: number; limit: number }> {
        const { page, limit, skip } = normalizePagination(input.page, input.limit);
        const incidentRepo = IncidentRepoProvider.getIncidentRepo();
        const res = await incidentRepo.listIncidents({
            orgId: input.orgId,
            serviceId: input.serviceId,
            status: input.status as IncidentStatus | undefined,
            severity: input.severity as Severity | undefined,
            assigneeId: input.assigneeId,
            skip,
            limit
        });

        return { ...res, page, limit };
    }

    async getIncidentById(incidentId: number): Promise<TPrismaIncident> {
        const incident = await IncidentRepoProvider.getIncidentRepo().getIncidentById(incidentId);
        if(!incident) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        return incident;
    }

    async getIncidentWithTimeline(
        incidentId: number
    ): Promise<{ incident: TPrismaIncident; timeline: TTimelineRecord | null }> {
        const incident = await this.getIncidentById(incidentId);
        const timeline = await TimelineRepoProvider.getTimelineRepo().getByIncidentId(incidentId);
        return { incident, timeline };
    }

    async updateIncident(
        incidentId: number,
        actorUser: TUser,
        input: {
            title?: string;
            severity?: SeverityEnum;
            status?: IncidentStatusEnum;
            assigneeId?: string | null;
        }
    ): Promise<TPrismaIncident> {
        const existing = await this.getIncidentById(incidentId);

        if(input.assigneeId) {
            await this.assertValidAssignee(existing.orgId, input.assigneeId);
        }

        const now = new Date();
        const nextStatus = input.status as IncidentStatus | undefined;
        const updatePayload: {
            title?: string;
            severity?: Severity;
            status?: IncidentStatus;
            assigneeId?: string | null;
            acknowledgedAt?: Date | null;
            resolvedAt?: Date | null;
        } = {
            ...(input.title !== undefined ? { title: input.title.trim() } : {}),
            ...(input.severity !== undefined ? { severity: input.severity as Severity } : {}),
            ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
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

        const updated = await IncidentRepoProvider.getIncidentRepo().updateIncident(incidentId, updatePayload);
        if(!updated) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        if(nextStatus && nextStatus !== existing.status) {
            await TimelineRepoProvider.getTimelineRepo().appendEntry(incidentId, existing.orgId, {
                type: IncidentEventTypeEnum.STATUS_CHANGE,
                actorUserId: actorUser.id,
                message: `Status changed from ${existing.status} to ${nextStatus} by ${actorUser.email}.`,
                metadata: { fromStatus: existing.status, toStatus: nextStatus }
            });
            await this.invalidateReports(existing.orgId);
        }

        return updated;
    }

    async acknowledgeIncident(incidentId: number, actorUser: TUser): Promise<TPrismaIncident> {
        const existing = await this.getIncidentById(incidentId);
        if(existing.status === IncidentStatus.RESOLVED) {
            throw new AppError('Resolved incident cannot be acknowledged', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
        }

        const now = new Date();
        const updated = await IncidentRepoProvider.getIncidentRepo().updateIncident(incidentId, {
            status: IncidentStatus.ACKNOWLEDGED,
            acknowledgedAt: existing.acknowledgedAt ?? now,
            assigneeId: existing.assigneeId ?? actorUser.id
        });
        if(!updated) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await TimelineRepoProvider.getTimelineRepo().appendEntry(incidentId, existing.orgId, {
            type: IncidentEventTypeEnum.ACKNOWLEDGED,
            actorUserId: actorUser.id,
            message: `Acknowledged by ${actorUser.name} (${actorUser.email}).`,
            metadata: null
        });

        await this.invalidateReports(existing.orgId);
        return updated;
    }

    async resolveIncident(incidentId: number, actorUser: TUser, resolutionNote?: string): Promise<TPrismaIncident> {
        const existing = await this.getIncidentById(incidentId);
        if(existing.status === IncidentStatus.RESOLVED) {
            throw new AppError('Incident is already resolved', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
        }

        const now = new Date();
        const updated = await IncidentRepoProvider.getIncidentRepo().updateIncident(incidentId, {
            status: IncidentStatus.RESOLVED,
            acknowledgedAt: existing.acknowledgedAt ?? now,
            resolvedAt: now
        });
        if(!updated) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await TimelineRepoProvider.getTimelineRepo().appendEntry(incidentId, existing.orgId, {
            type: IncidentEventTypeEnum.RESOLVED,
            actorUserId: actorUser.id,
            message: resolutionNote?.trim() || `Incident resolved by ${actorUser.name} (${actorUser.email}).`,
            metadata: null
        });

        await this.invalidateReports(existing.orgId);
        return updated;
    }

    async forceCloseIncident(incidentId: number, actorUser: TUser, reason?: string): Promise<TPrismaIncident> {
        const existing = await this.getIncidentById(incidentId);
        if(existing.status === IncidentStatus.RESOLVED) {
            throw new AppError('Incident is already resolved', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
        }

        const now = new Date();
        const updated = await IncidentRepoProvider.getIncidentRepo().updateIncident(incidentId, {
            status: IncidentStatus.RESOLVED,
            acknowledgedAt: existing.acknowledgedAt ?? now,
            resolvedAt: now
        });
        if(!updated) {
            throw new AppError('Incident not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await TimelineRepoProvider.getTimelineRepo().appendEntry(incidentId, existing.orgId, {
            type: IncidentEventTypeEnum.STATUS_CHANGE,
            actorUserId: actorUser.id,
            message: reason?.trim()
                ? `Force-closed by ${actorUser.email}: ${reason.trim()}`
                : `Force-closed by ${actorUser.email}.`,
            metadata: { forceClosed: true, previousStatus: existing.status }
        });

        await this.invalidateReports(existing.orgId);
        return updated;
    }

    async deleteIncident(incidentId: number): Promise<void> {
        const existing = await this.getIncidentById(incidentId);
        await Promise.all([
            IncidentRepoProvider.getIncidentRepo().deleteIncident(incidentId),
            TimelineRepoProvider.getTimelineRepo().deleteByIncidentId(incidentId),
            invalidateIncidentCache(incidentId),
            this.invalidateReports(existing.orgId)
        ]);
    }

    async listTimeline(incidentId: number): Promise<TTimelineRecord> {
        const incident = await this.getIncidentById(incidentId);
        const timeline = await TimelineRepoProvider.getTimelineRepo().getByIncidentId(incidentId);
        if(!timeline) {
            return {
                _id: '',
                incidentId: incident.id,
                orgId: incident.orgId,
                entries: [],
                createdAt: incident.triggeredAt,
                updatedAt: incident.triggeredAt
            };
        }
        return timeline;
    }

    async addTimelineEntry(
        incidentId: number,
        actorUser: TUser,
        input: { type?: IncidentEventTypeEnum; message: string; metadata?: unknown | null }
    ): Promise<TTimelineRecord> {
        const incident = await this.getIncidentById(incidentId);
        return TimelineRepoProvider.getTimelineRepo().appendEntry(incidentId, incident.orgId, {
            type: input.type ?? IncidentEventTypeEnum.COMMENT,
            actorUserId: actorUser.id,
            message: input.message.trim(),
            metadata: input.metadata ?? null
        });
    }

    async updateTimelineEntry(
        incidentId: number,
        entryId: string,
        input: { message?: string; metadata?: unknown | null }
    ): Promise<TTimelineRecord> {
        if(!isValidObjectId(entryId)) {
            throw new AppError('Invalid timeline entryId', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        await this.getIncidentById(incidentId);
        const updated = await TimelineRepoProvider.getTimelineRepo().updateEntry(incidentId, entryId, {
            ...(input.message !== undefined ? { message: input.message.trim() } : {}),
            ...(input.metadata !== undefined ? { metadata: input.metadata } : {})
        });

        if(!updated) {
            throw new AppError('Timeline entry not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        return updated;
    }

    async deleteTimelineEntry(incidentId: number, entryId: string): Promise<TTimelineRecord> {
        if(!isValidObjectId(entryId)) {
            throw new AppError('Invalid timeline entryId', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        await this.getIncidentById(incidentId);
        const updated = await TimelineRepoProvider.getTimelineRepo().removeEntry(incidentId, entryId);
        if(!updated) {
            throw new AppError('Timeline entry not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        return updated;
    }
}

export const incidentService = new IncidentService();
