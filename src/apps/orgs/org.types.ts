import { Static, Type } from 'typebox';
import {
    OrgRoleEnum,
    PaginationMetaSchema,
    StatusEnum,
    SystemRoleEnum
} from '../../types/common.js';
import {
    ListAuditLogsResponseSchema,
    TListAuditLogsResponse
} from '../admin/admin.types.js';

export { ListAuditLogsResponseSchema, type TListAuditLogsResponse };

export const OrgItemSchema = Type.Object({
    id: Type.Integer({ minimum: 1 }),
    name: Type.String(),
    slug: Type.String(),
    monthlyAlertQuota: Type.Integer({ minimum: 1 }),
    isSuspended: Type.Boolean(),
    myRole: Type.Optional(Type.Union([Type.Enum(OrgRoleEnum), Type.Null()])),
    createdAt: Type.String(),
    updatedAt: Type.String()
});
export type TOrgItem = Static<typeof OrgItemSchema>;

export const CreateOrgBodySchema = Type.Object({
    name: Type.String({ minLength: 2, maxLength: 100 }),
    slug: Type.Optional(Type.String({ minLength: 2, maxLength: 100 })),
    monthlyAlertQuota: Type.Optional(Type.Integer({ minimum: 1, maximum: 1000000 }))
});
export type TCreateOrgBody = Static<typeof CreateOrgBodySchema>;

export const UpdateOrgBodySchema = Type.Object({
    name: Type.Optional(Type.String({ minLength: 2, maxLength: 100 })),
    slug: Type.Optional(Type.String({ minLength: 2, maxLength: 100 }))
}, { minProperties: 1 });
export type TUpdateOrgBody = Static<typeof UpdateOrgBodySchema>;

export const OrgResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        organisation: OrgItemSchema
    })
});
export type TOrgResponse = Static<typeof OrgResponseSchema>;

export const ListOrgsResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        items: Type.Array(OrgItemSchema),
        meta: PaginationMetaSchema
    })
});
export type TListOrgsResponse = Static<typeof ListOrgsResponseSchema>;

export const OrgMemberItemSchema = Type.Object({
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
});
export type TOrgMemberItem = Static<typeof OrgMemberItemSchema>;

export const ListOrgMembersResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        items: Type.Array(OrgMemberItemSchema),
        meta: PaginationMetaSchema
    })
});
export type TListOrgMembersResponse = Static<typeof ListOrgMembersResponseSchema>;

export const AddOrgMemberBodySchema = Type.Object({
    userId: Type.Optional(Type.String({ minLength: 1 })),
    email: Type.Optional(Type.String({ minLength: 3, pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' })),
    role: Type.Enum(OrgRoleEnum)
});
export type TAddOrgMemberBody = Static<typeof AddOrgMemberBodySchema>;

export const UpdateOrgMemberBodySchema = Type.Object({
    role: Type.Enum(OrgRoleEnum)
});
export type TUpdateOrgMemberBody = Static<typeof UpdateOrgMemberBodySchema>;

export const OrgMemberResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        member: OrgMemberItemSchema
    })
});
export type TOrgMemberResponse = Static<typeof OrgMemberResponseSchema>;
