import { HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../../middleware/authenticateUserMiddleware.js';
import { checkAccessMiddleware } from '../../../middleware/checkAccessMiddleware.js';
import {
    AccessLevelEnum,
    OrgIdParamSchema,
    PaginationQuerySchema,
    ResourceEnum,
    SuccessMessageResultSchema
} from '../../../types/common.js';
import { AuditLogsQuerySchema, OrgMemberParamSchema } from '../../admin/admin.types.js';
import { addOrgMemberHandler } from '../handlers/AddOrgMemberHandler.js';
import { listOrgAuditLogsHandler } from '../handlers/ListOrgAuditLogsHandler.js';
import { listOrgMembersHandler } from '../handlers/ListOrgMembersHandler.js';
import { removeOrgMemberHandler } from '../handlers/RemoveOrgMemberHandler.js';
import { updateOrgMemberHandler } from '../handlers/UpdateOrgMemberHandler.js';
import {
    AddOrgMemberBodySchema,
    ListAuditLogsResponseSchema,
    ListOrgMembersResponseSchema,
    OrgMemberResponseSchema,
    UpdateOrgMemberBodySchema
} from '../org.types.js';

export const memberRoutes: RouteOptions[] = [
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
    }
];
