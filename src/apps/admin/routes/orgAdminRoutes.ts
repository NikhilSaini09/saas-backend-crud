import { HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../../middleware/authenticateUserMiddleware.js';
import { checkSuperAdminMiddleware } from '../../../middleware/checkSuperAdmin.js';
import { OrgIdParamSchema, PaginationQuerySchema } from '../../../types/common.js';
import {
    AdminListOrgsResponseSchema,
    AdminMemberResponseSchema,
    AdminOrgResponseSchema,
    AdminUpdateMemberRoleBodySchema,
    OrgMemberParamSchema,
    UpdateOrgQuotaBodySchema,
    UpdateOrgSuspendBodySchema
} from '../admin.types.js';
import { adminListOrgsHandler } from '../handlers/AdminListOrgsHandler.js';
import { adminUpdateMemberRoleHandler } from '../handlers/AdminUpdateMemberRoleHandler.js';
import { updateOrgQuotaHandler } from '../handlers/UpdateOrgQuotaHandler.js';
import { updateOrgSuspendHandler } from '../handlers/UpdateOrgSuspendHandler.js';

export const orgAdminRoutes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/orgs',
        schema: {
            querystring: PaginationQuerySchema,
            response: {
                200: AdminListOrgsResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: adminListOrgsHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/orgs/:orgId/quota',
        schema: {
            params: OrgIdParamSchema,
            body: UpdateOrgQuotaBodySchema,
            response: {
                200: AdminOrgResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: updateOrgQuotaHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/orgs/:orgId/suspend',
        schema: {
            params: OrgIdParamSchema,
            body: UpdateOrgSuspendBodySchema,
            response: {
                200: AdminOrgResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: updateOrgSuspendHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/orgs/:orgId/members/:userId/role',
        schema: {
            params: OrgMemberParamSchema,
            body: AdminUpdateMemberRoleBodySchema,
            response: {
                200: AdminMemberResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: adminUpdateMemberRoleHandler
    }
];
