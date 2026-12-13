import { TOrgMemberWithUser, TPrismaOrganisation } from '../../../data/data.types.js';
import { IAuditLogs } from '../../../data/models/audit_logs.js';
import { ISuperAdminAlert } from '../../../data/models/super_admin_alert.js';
import { OrgRoleEnum, SystemRoleEnum } from '../../../types/common.js';
import { toIsoString } from '../../../utils/slugUtil.js';
import {
    TAdminMemberResponse,
    TAdminOrgItem,
    TSerializedAuditLogItem,
    TSerializedSuperAdminAlert
} from '../admin.types.js';

export const serializeAdminOrg = (org: TPrismaOrganisation): TAdminOrgItem => ({
    id: org.id,
    name: org.name,
    slug: org.slug,
    monthlyAlertQuota: org.monthlyAlertQuota,
    isSuspended: org.isSuspended,
    createdAt: toIsoString(org.createdAt),
    updatedAt: toIsoString(org.updatedAt)
});

export const serializeAdminMember = (member: TOrgMemberWithUser): TAdminMemberResponse['result']['member'] => ({
    id: member.id,
    userId: member.userId,
    orgId: member.orgId,
    role: member.role as OrgRoleEnum,
    joinedAt: toIsoString(member.joinedAt),
    user: {
        id: member.user.id,
        name: member.user.name,
        email: member.user.email,
        systemRole: member.user.systemRole as SystemRoleEnum,
        isActive: member.user.isActive
    }
});

export const serializeAuditLog = (doc: IAuditLogs): TSerializedAuditLogItem => ({
    id: String(doc._id),
    ipAddress: doc.ipAddress,
    userAgent: doc.userAgent ?? null,
    host: doc.host ?? null,
    userId: doc.userId,
    method: doc.method,
    path: doc.path,
    url: doc.url,
    orgId: doc.orgId ?? null,
    contentType: doc.contentType ?? null,
    updateObject: doc.updateObject ?? null,
    responseStatusCode: doc.responseStatusCode ?? null,
    requestTimeStamp: toIsoString(doc.requestTimeStamp),
    responseTimeMS: doc.responseTimeMS,
    userName: doc.userName,
    userEmail: doc.userEmail,
    userSystemRole: doc.userSystemRole
});

export const serializeSuperAdminAlert = (doc: ISuperAdminAlert): TSerializedSuperAdminAlert => ({
    id: String(doc._id),
    eventType: doc.eventType,
    severity: doc.severity ?? null,
    actorUserEmail: doc.actorUserEmail,
    actorSystemRole: doc.actorSystemRole,
    orgId: doc.orgId ?? null,
    targetResource: {
        type: doc.targetResource.type,
        id: doc.targetResource.id
    },
    summary: doc.summary,
    diff: doc.diff
        ? {
              before: doc.diff.before ?? null,
              after: doc.diff.after ?? null
          }
        : null,
    ip: doc.ip ?? null,
    isRead: doc.isRead,
    createdAt: toIsoString(doc.createdAt),
    updatedAt: toIsoString(doc.updatedAt)
});
