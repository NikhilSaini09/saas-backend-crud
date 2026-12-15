import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import {
    AccessLevelEnum,
    OrgIdParamSchema,
    PaginationQuerySchema,
    ResourceEnum,
    SuccessMessageResultSchema
} from '../../types/common.js';
import {
    AddOrgMemberBodySchema,
    CreateOrgBodySchema,
    ListOrgMembersResponseSchema,
    ListOrgsResponseSchema,
    OrgMemberResponseSchema,
    OrgResponseSchema,
    UpdateOrgBodySchema,
    UpdateOrgMemberBodySchema } from './org.types.js';
import { authenticateUserMiddleware } from '../../middleware/authenticateUserMiddleware.js';
import { checkAccessMiddleware } from '../../middleware/checkAccessMiddleware.js';
import { listOrgMembersHandler } from './handlers/ListOrgMembersHandler.js';
import { addOrgMemberHandler } from './handlers/AddOrgMemberHandler.js';
import { AuditLogsQuerySchema, ListAuditLogsResponseSchema, OrgMemberParamSchema } from '../admin/admin.types.js';
import { updateOrgMemberHandler } from './handlers/updateOrgMemberHandler.js';
import { removeOrgMemberHandler } from './handlers/RemoveOrgMemberHandler.js';
import { listOrgAuditLogsHandler } from './handlers/ListOrgAuditLogsHandler.js';
import { createOrgHandler } from './handlers/CreateOrgHandler.js';
import { listOrgsHandler } from './handlers/ListOrgsHandler.js';
import { getOrgHandler } from './handlers/GetOrgHandler.js';
import { updateOrgHandler } from './handlers/updateOrgHandler.js';
import { deleteOrgHandler } from './handlers/DeleteOrgHandler.js';

const routes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/:orgId/members',
        schema: {
            params: OrgIdParamSchema,
            querystring: PaginationQuerySchema,
            response: {
                200: ListOrgMembersResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.MEMBERS)
        ],
        handler: listOrgMembersHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/:orgId/members',
        schema: {
            params: OrgIdParamSchema,
            body: AddOrgMemberBodySchema,
            response: {
                201: OrgMemberResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.CREATE, ResourceEnum.MEMBERS)
        ],
        handler: addOrgMemberHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/:orgId/members/:userId',
        schema: {
            params: OrgMemberParamSchema,
            body: UpdateOrgMemberBodySchema,
            response: {
                200: OrgMemberResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.UPDATE, ResourceEnum.MEMBERS)
        ],
        handler: updateOrgMemberHandler
    },
    {
        method: 'DELETE' as HTTPMethods,
        url: '/:orgId/members/:userId',
        schema: {
            params: OrgMemberParamSchema,
            response: {
                200: SuccessMessageResultSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.DELETE, ResourceEnum.MEMBERS)
        ],
        handler: removeOrgMemberHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/:orgId/audit-logs',
        schema: {
            params: OrgIdParamSchema,
            querystring: AuditLogsQuerySchema,
            response: {
                200: ListAuditLogsResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.AUDIT_LOGS)
        ],
        handler: listOrgAuditLogsHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/',
        schema: {
            body: CreateOrgBodySchema,
            response: {
                201: OrgResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.CREATE, ResourceEnum.ORGANISATIONS)
        ],
        handler: createOrgHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/',
        schema: {
            querystring: PaginationQuerySchema,
            response: {
                200: ListOrgsResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware],
        handler: listOrgsHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/:orgId',
        schema: {
            params: OrgIdParamSchema,
            response: {
                200: OrgResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.ORGANISATIONS)
        ],
        handler: getOrgHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/:orgId',
        schema: {
            params: OrgIdParamSchema,
            body: UpdateOrgBodySchema,
            response: {
                200: OrgResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.UPDATE, ResourceEnum.ORGANISATIONS)
        ],
        handler: updateOrgHandler
    },
    {
        method: 'DELETE' as HTTPMethods,
        url: '/:orgId',
        schema: {
            params: OrgIdParamSchema,
            response: {
                200: SuccessMessageResultSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.DELETE, ResourceEnum.ORGANISATIONS)
        ],
        handler: deleteOrgHandler
    }
];

export const orgRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    routes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};