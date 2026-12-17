import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import { listUsers } from './handlers/ListUsersHandler.js';
import { checkSuperAdminMiddleware } from '../../middleware/checkSuperAdmin.js';
import { authenticateUserMiddleware } from '../../middleware/authenticateUserMiddleware.js';
import { deactivateUserHandler } from './handlers/DeactivateUserHandler.js';
import { adminListOrgsHandler } from './handlers/AdminListOrgsHandler.js';
import { updateOrgQuotaHandler } from './handlers/UpdateOrgQuotaHandler.js';
import { updateOrgSuspendHandler } from './handlers/UpdateOrgSuspendHandler.js';
import { adminUpdateMemberRoleHandler } from './handlers/AdminUpdateMemberRoleHandler.js';
import { listAuditLogsHandler } from './handlers/ListAuditLogsHandler.js';
import { listAlertsHandler } from './handlers/ListAlertHandler.js';
import { markAlertReadHandler } from './handlers/MarkAlertReadHandler.js';
import {
    AdminListOrgsResponseSchema,
    AdminMemberResponseSchema,
    AdminOrgResponseSchema,
    AdminUpdateMemberRoleBodySchema,
    AdminUserActionResponseSchema,
    AlertActionResponseSchema,
    AlertIdParamSchema,
    AlertsQuerySchema,
    AuditLogsQuerySchema,
    DeactivateUserBodySchema,
    ListAlertsResponseSchema,
    ListAuditLogsResponseSchema,
    ListUsersResponseSchema,
    MarkAlertReadBodySchema,
    OrgMemberParamSchema,
    UpdateOrgQuotaBodySchema,
    UpdateOrgSuspendBodySchema,
    UserIdParamSchema
} from './admin.types.js';
import { OrgIdParamSchema, PaginationQuerySchema } from '../../types/common.js';
import { AuthTokenResultSchema, RegisterBodySchema } from '../auth/auth.types.js';
import { registerSuperAdminHandler } from './handlers/RegisterSuperAdminHandler.js';

const adminRoutes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/users',
        schema: {
            querystring: PaginationQuerySchema,
            response: {
                200: ListUsersResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: listUsers
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/users/:userId/deactivate',
        schema: {
            params: UserIdParamSchema,
            body: DeactivateUserBodySchema,
            response: {
                200: AdminUserActionResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: deactivateUserHandler
    },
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
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/audit-logs',
        schema: {
            querystring: AuditLogsQuerySchema,
            response: {
                200: ListAuditLogsResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: listAuditLogsHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/alerts',
        schema: {
            querystring: AlertsQuerySchema,
            response: {
                200: ListAlertsResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: listAlertsHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/alerts/:alertId/read',
        schema: {
            params: AlertIdParamSchema,
            body: MarkAlertReadBodySchema,
            response: {
                200: AlertActionResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: markAlertReadHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/users/create-super-admin',
        schema: {
            body: RegisterBodySchema,
            response: {
                201: AuthTokenResultSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: registerSuperAdminHandler
    }
];

export const adminRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    adminRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};