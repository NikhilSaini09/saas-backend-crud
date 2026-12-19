import { IncidentEventTypeEnum, RunbookStepTypeEnum, SeverityEnum } from '../types/common.js';
import { IncidentStatus, OrgRole, ServiceTier, Severity, SystemRole } from './models/prisma/generated/prisma-client-auth/index.js';

export enum RequestHeadersEnum {
    USER_AGENT = 'user-agent',
    HOST = 'host'
}

export type TOrgMember = {
    userId: string;
    orgId: number;
    role: OrgRole;
};

export type TPrismaUser = {
    id?: string;
    name: string;
    email: string;
    systemRole: SystemRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
};

export type TAuthUserWithPassword = {
    id: string;
    name: string;
    email: string;
    passwordHash: string | null;
    systemRole: SystemRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
};

export type TCreateUserInput = {
    name: string;
    email: string;
    passwordHash: string;
    systemRole?: SystemRole;
    isActive?: boolean;
};

export type TCreateRefreshTokenInput = {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
};

export type TIncidentReportSummary = {
    orgId: number | null;
    totalIncidents: number;
    byStatus: Record<string, number>;
    bySeverity: Record<string, number>;
};

export type TRotateRefreshSession = {
    previousSessionId: string;
    newSessionId: string;
    user: TPrismaUser;
};

export type TCachedOrgMembership = { isMember: false }
    | { isMember: true; role: OrgRole; isSuspended: boolean; isUserActive: boolean };

export type TPaginatedResult<T> = {
    items: T[];
    total: number;
};

export type TPrismaOrganisation = {
    id: number;
    name: string;
    slug: string;
    monthlyAlertQuota: number;
    isSuspended: boolean;
    createdAt: Date;
    updatedAt: Date;
};

export type TOrgWithMemberRole = TPrismaOrganisation & {
    myRole?: OrgRole | null;
};

export type TCreateOrganisationInput = {
    name: string;
    slug: string;
    monthlyAlertQuota?: number;
    ownerUserId: string;
};

export type TUpdateOrganisationInput = {
    name?: string;
    slug?: string;
    monthlyAlertQuota?: number;
    isSuspended?: boolean;
};

export type TOrgMemberWithUser = {
    id: number;
    userId: string;
    orgId: number;
    role: OrgRole;
    joinedAt: Date;
    user: {
        id: string;
        name: string;
        email: string;
        systemRole: SystemRole;
        isActive: boolean;
    };
};

export type TPrismaService = {
    id: number;
    orgId: number;
    name: string;
    slug: string;
    tier: ServiceTier;
    slaResponseMins: number;
    createdAt: Date;
    updatedAt: Date;
};

export type TCreateServiceInput = {
    orgId: number;
    name: string;
    slug: string;
    tier?: ServiceTier;
    slaResponseMins?: number;
};

export type TUpdateServiceInput = {
    name?: string;
    slug?: string;
    tier?: ServiceTier;
    slaResponseMins?: number;
};

export type TPrismaOnCallSchedule = {
    id: number;
    serviceId: number;
    userId: string;
    priorityLevel: number;
    shiftStart: Date;
    shiftEnd: Date;
    user?: {
        id: string;
        name: string;
        email: string;
        isActive: boolean;
    };
};

export type TCreateScheduleInput = {
    serviceId: number;
    userId: string;
    priorityLevel?: number;
    shiftStart: Date;
    shiftEnd: Date;
};

export type TUpdateScheduleInput = {
    userId?: string;
    priorityLevel?: number;
    shiftStart?: Date;
    shiftEnd?: Date;
};

export type TPrismaIncident = {
    id: number;
    orgId: number;
    serviceId: number;
    assigneeId: string | null;
    fingerprint: string;
    title: string;
    severity: Severity;
    status: IncidentStatus;
    triggeredAt: Date;
    acknowledgedAt: Date | null;
    resolvedAt: Date | null;
};

export type TCreateIncidentInput = {
    orgId: number;
    serviceId: number;
    assigneeId?: string | null;
    fingerprint: string;
    title: string;
    severity?: Severity;
};

export type TListIncidentsFilter = {
    orgId: number;
    serviceId?: number;
    status?: IncidentStatus;
    severity?: Severity;
    assigneeId?: string;
    skip: number;
    limit: number;
};

export type TUpdateIncidentInput = {
    assigneeId?: string | null;
    title?: string;
    severity?: Severity;
    status?: IncidentStatus;
    acknowledgedAt?: Date | null;
    resolvedAt?: Date | null;
};

export type TListAuditLogsFilter = {
    orgId?: number;
    userId?: string;
    method?: string;
    responseStatusCode?: number;
    skip: number;
    limit: number;
};

export type TListSuperAdminAlertsFilter = {
    orgId?: number;
    isRead?: boolean;
    severity?: SeverityEnum;
    skip: number;
    limit: number;
};

export type TTimelineEntryData = {
    _id: string;
    type: IncidentEventTypeEnum;
    actorUserId: string | null;
    message: string;
    metadata: unknown | null;
    createdAt: Date;
    updatedAt: Date;
};

export type TTimelineRecord = {
    _id: string;
    incidentId: number;
    orgId: number;
    entries: TTimelineEntryData[];
    createdAt: Date;
    updatedAt: Date;
};

export type TCreateTimelineEntryInput = {
    type: IncidentEventTypeEnum;
    actorUserId: string | null;
    message: string;
    metadata?: unknown | null;
};

export type TUpdateTimelineEntryInput = {
    message?: string;
    metadata?: unknown | null;
};

export type TRunbookStepData = {
    order: number;
    title: string;
    stepType: RunbookStepTypeEnum;
    config: unknown | null;
};

export type TRunbookRecord = {
    _id: string;
    orgId: number;
    serviceId: number;
    name: string;
    triggerSeverities: SeverityEnum[];
    steps: TRunbookStepData[];
    createdAt: Date;
    updatedAt: Date;
};

export type TCreateRunbookInput = {
    orgId: number;
    serviceId: number;
    name: string;
    triggerSeverities?: SeverityEnum[];
    steps?: TRunbookStepData[];
};

export type TUpdateRunbookInput = {
    name?: string;
    triggerSeverities?: SeverityEnum[];
    steps?: TRunbookStepData[];
};

export type TLeanTimelineDoc = {
    _id: unknown;
    incidentId: number;
    orgId: number;
    entries?: Array<{
        _id?: unknown;
        type: IncidentEventTypeEnum;
        actorUserId?: string | null;
        message: string;
        metadata?: unknown | null;
        createdAt?: Date;
        updatedAt?: Date;
    }>;
    createdAt: Date;
    updatedAt: Date;
};

export type TLeanRunbookDoc = {
    _id: unknown;
    orgId: number;
    serviceId: number;
    name: string;
    triggerSeverities?: SeverityEnum[];
    steps?: Array<{
        order: number;
        title: string;
        stepType: RunbookStepTypeEnum;
        config: unknown | null;
    }>;
    createdAt: Date;
    updatedAt: Date;
};

export const mapTimelineRecord = (doc: TLeanTimelineDoc): TTimelineRecord => ({
    _id: String(doc._id),
    incidentId: doc.incidentId,
    orgId: doc.orgId,
    entries: (doc.entries ?? []).map((entry): TTimelineEntryData => ({
        _id: String(entry._id ?? ''),
        type: entry.type,
        actorUserId: entry.actorUserId ?? null,
        message: entry.message,
        metadata: entry.metadata ?? null,
        createdAt: entry.createdAt ?? doc.createdAt,
        updatedAt: entry.updatedAt ?? doc.updatedAt
    })),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
});

export const mapRunbookRecord = (doc: TLeanRunbookDoc): TRunbookRecord => ({
    _id: String(doc._id),
    orgId: doc.orgId,
    serviceId: doc.serviceId,
    name: doc.name,
    triggerSeverities: doc.triggerSeverities ?? [],
    steps: doc.steps ?? [],
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
});