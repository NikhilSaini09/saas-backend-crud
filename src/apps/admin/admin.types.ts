import { Type, Static } from 'typebox';
import {
    OrgRoleEnum,
    PaginationMetaSchema,
    PaginationQuerySchema,
    SeverityEnum,
    StatusEnum,
    SuperAdminAlertTypeEnum,
    SystemRoleEnum,
    UserSchema
} from '../../types/common.js';

export const AuditLogEntrySchema = Type.Object({
    _id: Type.Optional(Type.String()),
    ipAddress: Type.String(),
    userAgent: Type.Optional(Type.String()),
    host: Type.Optional(Type.String()),
    userId: Type.String(),
    method: Type.String(),
    path: Type.String(),
    url: Type.String(),
    orgId: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    contentType: Type.Optional(Type.String()),
    updateObject: Type.Optional(Type.Any({})),
    responseStatusCode: Type.Optional(Type.Number()),
    requestTimeStamp: Type.Unsafe<Date>({ type: 'string', format: 'date-time' }),
    responseTimeMS: Type.Number(),
    userName: Type.String(),
    userEmail: Type.String(),
    userSystemRole: Type.String()
});
export type TAuditLogEntry = Static<typeof AuditLogEntrySchema>;

export const SuperAdminAlertSchema = Type.Object({
    _id: Type.Optional(Type.String()),
    eventType: Type.Enum(SuperAdminAlertTypeEnum),
    severity: Type.Union([Type.Enum(SeverityEnum), Type.Null()]),
    actorUserEmail: Type.String(),
    actorSystemRole: Type.Enum(SystemRoleEnum),
    orgId: Type.Optional(Type.Union([Type.Number(), Type.Null()])),
    targetResource: Type.Object({
        type: Type.String(),
        id: Type.String()
    }),
    summary: Type.String(),
    diff: Type.Optional(Type.Object({
        before: Type.Any(),
        after: Type.Any()
    })),
    ip: Type.Optional(Type.String()),
    isRead: Type.Optional(Type.Boolean())
});
export type TSuperAdminAlert = Static<typeof SuperAdminAlertSchema>;

export const ListUsersResponseSchema = Type.Array(
    Type.Object({
        id: Type.Optional(Type.String()),
        name: Type.String(),
        email: Type.String(),
        systemRole: Type.String(),
        isActive: Type.Boolean(),
        createdAt: Type.String(),
        updatedAt: Type.String()
    })
);
export type TListUsersResponse = Static<typeof ListUsersResponseSchema>;

export const UserIdParamSchema = Type.Object({
    userId: Type.String({ minLength: 1 })
});
export type TUserIdParam = Static<typeof UserIdParamSchema>;

export const DeactivateUserBodySchema = Type.Object({
    isActive: Type.Optional(Type.Boolean())
});
export type TDeactivateUserBody = Static<typeof DeactivateUserBodySchema>;

export const AdminUserActionResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        user: UserSchema
    })
});
export type TAdminUserActionResponse = Static<typeof AdminUserActionResponseSchema>;

export const AdminOrgItemSchema = Type.Object({
    id: Type.Integer({ minimum: 1 }),
    name: Type.String(),
    slug: Type.String(),
    monthlyAlertQuota: Type.Integer({ minimum: 1 }),
    isSuspended: Type.Boolean(),
    createdAt: Type.String(),
    updatedAt: Type.String()
});
export type TAdminOrgItem = Static<typeof AdminOrgItemSchema>;

export const AdminListOrgsResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        items: Type.Array(AdminOrgItemSchema),
        meta: PaginationMetaSchema
    })
});
export type TAdminListOrgsResponse = Static<typeof AdminListOrgsResponseSchema>;

export const UpdateOrgQuotaBodySchema = Type.Object({
    monthlyAlertQuota: Type.Integer({ minimum: 1, maximum: 1000000 })
});
export type TUpdateOrgQuotaBody = Static<typeof UpdateOrgQuotaBodySchema>;

export const UpdateOrgSuspendBodySchema = Type.Object({
    isSuspended: Type.Boolean()
});
export type TUpdateOrgSuspendBody = Static<typeof UpdateOrgSuspendBodySchema>;

export const AdminOrgResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        organisation: AdminOrgItemSchema
    })
});
export type TAdminOrgResponse = Static<typeof AdminOrgResponseSchema>;

export const OrgMemberParamSchema = Type.Object({
    orgId: Type.Integer({ minimum: 1 }),
    userId: Type.String({ minLength: 1 })
});
export type TOrgMemberParam = Static<typeof OrgMemberParamSchema>;

export const AdminUpdateMemberRoleBodySchema = Type.Object({
    role: Type.Enum(OrgRoleEnum)
});
export type TAdminUpdateMemberRoleBody = Static<typeof AdminUpdateMemberRoleBodySchema>;

export const AdminMemberResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        member: Type.Object({
            id: Type.Integer({ minimum: 1 }),
            userId: Type.String(),
            orgId: Type.Integer({ minimum: 1 }),
            role: Type.Enum(OrgRoleEnum),
            joinedAt: Type.String(),
            user: Type.Object({
                id: Type.String(),
                name: Type.String(),
                email: Type.String(),
                systemRole: Type.Enum(SystemRoleEnum),
                isActive: Type.Boolean()
            })
        })
    })
});
export type TAdminMemberResponse = Static<typeof AdminMemberResponseSchema>;

export const AuditLogsQuerySchema = Type.Intersect([
    PaginationQuerySchema,
    Type.Object({
        orgId: Type.Optional(Type.Integer({ minimum: 1 })),
        userId: Type.Optional(Type.String({ minLength: 1 })),
        method: Type.Optional(Type.String({ minLength: 1 })),
        responseStatusCode: Type.Optional(Type.Integer({ minimum: 100, maximum: 599 }))
    })
]);
export type TAuditLogsQuery = Static<typeof AuditLogsQuerySchema>;

export const SerializedAuditLogItemSchema = Type.Object({
    id: Type.String(),
    ipAddress: Type.String(),
    userAgent: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    host: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    userId: Type.String(),
    method: Type.String(),
    path: Type.String(),
    url: Type.String(),
    orgId: Type.Union([Type.Integer(), Type.Null()]),
    contentType: Type.Optional(Type.Union([Type.String(), Type.Null()])),
    updateObject: Type.Optional(Type.Any()),
    responseStatusCode: Type.Union([Type.Integer(), Type.Null()]),
    requestTimeStamp: Type.String(),
    responseTimeMS: Type.Number(),
    userName: Type.String(),
    userEmail: Type.String(),
    userSystemRole: Type.String()
});
export type TSerializedAuditLogItem = Static<typeof SerializedAuditLogItemSchema>;

export const ListAuditLogsResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        items: Type.Array(SerializedAuditLogItemSchema),
        meta: PaginationMetaSchema
    })
});
export type TListAuditLogsResponse = Static<typeof ListAuditLogsResponseSchema>;

export const AlertsQuerySchema = Type.Intersect([
    PaginationQuerySchema,
    Type.Object({
        orgId: Type.Optional(Type.Integer({ minimum: 1 })),
        isRead: Type.Optional(Type.Boolean()),
        severity: Type.Optional(Type.Enum(SeverityEnum))
    })
]);
export type TAlertsQuery = Static<typeof AlertsQuerySchema>;

export const AlertIdParamSchema = Type.Object({
    alertId: Type.String({ minLength: 24, maxLength: 24 })
});
export type TAlertIdParam = Static<typeof AlertIdParamSchema>;

export const MarkAlertReadBodySchema = Type.Object({
    isRead: Type.Optional(Type.Boolean())
});
export type TMarkAlertReadBody = Static<typeof MarkAlertReadBodySchema>;

export const SerializedSuperAdminAlertSchema = Type.Object({
    id: Type.String(),
    eventType: Type.Enum(SuperAdminAlertTypeEnum),
    severity: Type.Union([Type.Enum(SeverityEnum), Type.Null()]),
    actorUserEmail: Type.String(),
    actorSystemRole: Type.Enum(SystemRoleEnum),
    orgId: Type.Union([Type.Integer(), Type.Null()]),
    targetResource: Type.Object({
        type: Type.String(),
        id: Type.String()
    }),
    summary: Type.String(),
    diff: Type.Union([
        Type.Object({
            before: Type.Any(),
            after: Type.Any()
        }),
        Type.Null()
    ]),
    ip: Type.Union([Type.String(), Type.Null()]),
    isRead: Type.Boolean(),
    createdAt: Type.String(),
    updatedAt: Type.String()
});
export type TSerializedSuperAdminAlert = Static<typeof SerializedSuperAdminAlertSchema>;

export const ListAlertsResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        items: Type.Array(SerializedSuperAdminAlertSchema),
        meta: PaginationMetaSchema
    })
});
export type TListAlertsResponse = Static<typeof ListAlertsResponseSchema>;

export const AlertActionResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        alert: SerializedSuperAdminAlertSchema
    })
});
export type TAlertActionResponse = Static<typeof AlertActionResponseSchema>;