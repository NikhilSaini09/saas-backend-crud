import { Type, Static } from 'typebox';

export enum NodeEnvEnum {
    DEVELOPMENT = 'development',
    STAGING = 'staging',
    PRODUCTION = 'production'
}

export enum AccessLevelEnum {
    CREATE = 'create',
    READ = 'read',
    UPDATE = 'update',
    DELETE = 'delete'
}

export enum ResourceEnum {
    USERS = 'users',
    ORGANISATIONS = 'orgs',
    MEMBERS = 'members',
    SERVICES = 'services',
    SCHEDULES = 'schedules',
    INCIDENTS = 'incidents',
    TIMELINES = 'timelines',
    RUNBOOKS = 'runbooks',
    AUDIT_LOGS = 'audit-logs',
    ALERTS = 'alerts',
    REPORTS = 'reports'
}

export enum StatusEnum {
    SUCCESS = 'SUCCESS',
    FAILURE = 'FAILURE'
}

export enum SystemRoleEnum {
    USER = 'USER',
    SUPER_ADMIN = 'SUPER_ADMIN'
}

export enum OrgRoleEnum {
    OWNER = 'OWNER',
    ADMIN = 'ADMIN',
    RESPONDER = 'RESPONDER',
    VIEWER = 'VIEWER'
}

export enum IncidentEventTypeEnum {
    TRIGGERED = 'TRIGGERED',
    DEDUPLICATED = 'DEDUPLICATED',
    ACKNOWLEDGED = 'ACKNOWLEDGED',
    ESCALATED = 'ESCALATED',
    COMMENT = 'COMMENT',
    STATUS_CHANGE = 'STATUS_CHANGE',
    RUNBOOK_EXECUTED = 'RUNBOOK_EXECUTED',
    MITIGATED = 'MITIGATED',
    RESOLVED = 'RESOLVED'
}

export enum SeverityEnum {
    SEV1 = 'SEV1',
    SEV2 = 'SEV2',
    SEV3 = 'SEV3',
    SEV4 = 'SEV4'
}

export enum ServiceTierEnum {
    CRITICAL = 'CRITICAL',
    STANDARD = 'STANDARD',
    INTERNAL = 'INTERNAL'
}

export enum IncidentStatusEnum {
    TRIGGERED = 'TRIGGERED',
    ACKNOWLEDGED = 'ACKNOWLEDGED',
    ESCALATED = 'ESCALATED',
    MITIGATED = 'MITIGATED',
    RESOLVED = 'RESOLVED'
}

export enum RunbookStepTypeEnum {
    HTTP_CHECK = 'HTTP_CHECK',
    SHELL_COMMAND = 'SHELL_COMMAND',
    MANUAL_APPROVAL = 'MANUAL_APPROVAL'
}

export enum SuperAdminAlertTypeEnum {
    ORG_QUOTA_CHANGED = 'ORG_QUOTA_CHANGED',
    ORG_SUSPENDED = 'ORG_SUSPENDED',
    USER_DEACTIVATED = 'USER_DEACTIVATED',
    ROLE_ESCALATED = 'ROLE_ESCALATED',
    SERVICE_DELETED = 'SERVICE_DELETED',
    INCIDENT_FORCE_CLOSED = 'INCIDENT_FORCE_CLOSED'
}

export enum ErrorCodeEnum {
    AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
    ACCESS_DENIED = 'ACCESS_DENIED',
    EMAIL_VALIDATION_FAILED = 'EMAIL_VALIDATION_FAILED',
    USER_NOT_FOUND = 'USER_NOT_FOUND',
    SUPER_ADMIN_NOT_FOUND = 'SUPER_ADMIN_NOT_FOUND',
    INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
    INPUT_VALIDATION_FAILED = 'INPUT_VALIDATION_FAILED',
    NOT_FOUND = 'NOT_FOUND',
    BAD_REQUEST = 'BAD_REQUEST',
    CONFLICT = 'CONFLICT',
    QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
    RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED'
}

export const AnySchema = Type.Any();
export type TAny = Static<typeof AnySchema>;

export const UserSchema = Type.Object({
    id: Type.String(),
    name: Type.String(),
    email: Type.String(),
    systemRole: Type.Enum(SystemRoleEnum),
    isActive: Type.Boolean(),
    createdAt: Type.String(),
    updatedAt: Type.String()
});
export type TUser = Static<typeof UserSchema>;

export const ErrorResultSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    error: Type.Object({
        message: Type.String(),
        code: Type.Enum(ErrorCodeEnum)
    }),
    result: Type.Optional(Type.Null())
});
export type TErrorResult = Static<typeof ErrorResultSchema>;

export const PaginationQuerySchema = Type.Object({
    search: Type.Optional(Type.String()),
    page: Type.Optional(Type.Integer({ minimum: 1 })),
    limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
    status: Type.Optional(Type.String()),
    role: Type.Optional(Type.String())
});
export type TPaginationQuery = Static<typeof PaginationQuerySchema>;

export const PaginationMetaSchema = Type.Object({
    page: Type.Integer({ minimum: 1 }),
    limit: Type.Integer({ minimum: 1 }),
    total: Type.Integer({ minimum: 0 }),
    totalPages: Type.Integer({ minimum: 0 })
});
export type TPaginationMeta = Static<typeof PaginationMetaSchema>;

export const SuccessMessageResultSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        message: Type.String()
    })
});
export type TSuccessMessageResult = Static<typeof SuccessMessageResultSchema>;

export const OrgIdParamSchema = Type.Object({
    orgId: Type.Integer({ minimum: 1 })
});
export type TOrgIdParam = Static<typeof OrgIdParamSchema>;

export const ServiceIdParamSchema = Type.Object({
    serviceId: Type.Integer({ minimum: 1 })
});
export type TServiceIdParam = Static<typeof ServiceIdParamSchema>;

export const IncidentIdParamSchema = Type.Object({
    incidentId: Type.Integer({ minimum: 1 })
});
export type TIncidentIdParam = Static<typeof IncidentIdParamSchema>;

export const OrgIdQuerySchema = Type.Object({
    orgId: Type.Optional(Type.Integer({ minimum: 1 }))
});
export type TOrgIdQuery = Static<typeof OrgIdQuerySchema>;