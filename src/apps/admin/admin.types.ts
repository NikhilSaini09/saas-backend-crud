import { Type, Static } from 'typebox';
import { SeverityEnum, SuperAdminAlertTypeEnum, SystemRoleEnum } from '../../types/common.js';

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