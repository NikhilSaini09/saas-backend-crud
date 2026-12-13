import { TOrgMemberWithUser, TOrgWithMemberRole } from '../../../data/data.types.js';
import { OrgRoleEnum, SystemRoleEnum } from '../../../types/common.js';
import { toIsoString } from '../../../utils/slugUtil.js';
import { TOrgItem, TOrgMemberItem } from '../org.types.js';

export const serializeOrg = (org: TOrgWithMemberRole): TOrgItem => ({
    id: org.id,
    name: org.name,
    slug: org.slug,
    monthlyAlertQuota: org.monthlyAlertQuota,
    isSuspended: org.isSuspended,
    ...(org.myRole !== undefined
        ? { myRole: (org.myRole as OrgRoleEnum | null) ?? null }
        : {}),
    createdAt: toIsoString(org.createdAt),
    updatedAt: toIsoString(org.updatedAt)
});

export const serializeOrgMember = (member: TOrgMemberWithUser): TOrgMemberItem => ({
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
