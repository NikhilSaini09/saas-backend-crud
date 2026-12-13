import { TPrismaIncident, TTimelineRecord } from '../../../data/data.types.js';
import { IncidentStatusEnum, SeverityEnum } from '../../../types/common.js';
import { toIsoString, toNullableIsoString } from '../../../utils/slugUtil.js';
import { TIncidentItem, TTimelineDocument } from '../incident.types.js';

export const serializeIncident = (incident: TPrismaIncident): TIncidentItem => ({
    id: incident.id,
    orgId: incident.orgId,
    serviceId: incident.serviceId,
    assigneeId: incident.assigneeId ?? null,
    fingerprint: incident.fingerprint,
    title: incident.title,
    severity: incident.severity as SeverityEnum,
    status: incident.status as IncidentStatusEnum,
    triggeredAt: toIsoString(incident.triggeredAt),
    acknowledgedAt: toNullableIsoString(incident.acknowledgedAt),
    resolvedAt: toNullableIsoString(incident.resolvedAt)
});

export const serializeTimeline = (timeline: TTimelineRecord): TTimelineDocument => ({
    id: timeline._id,
    incidentId: timeline.incidentId,
    orgId: timeline.orgId,
    entries: timeline.entries.map((entry) => ({
        id: entry._id,
        type: entry.type,
        actorUserId: entry.actorUserId ?? null,
        message: entry.message,
        metadata: entry.metadata ?? null,
        createdAt: toIsoString(entry.createdAt),
        updatedAt: toIsoString(entry.updatedAt)
    })),
    createdAt: toIsoString(timeline.createdAt),
    updatedAt: toIsoString(timeline.updatedAt)
});
