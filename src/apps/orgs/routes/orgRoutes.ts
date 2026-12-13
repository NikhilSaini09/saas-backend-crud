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
import { createOrgHandler } from '../handlers/CreateOrgHandler.js';
import { deleteOrgHandler } from '../handlers/DeleteOrgHandler.js';
import { getOrgHandler } from '../handlers/GetOrgHandler.js';
import { listOrgsHandler } from '../handlers/ListOrgsHandler.js';
import { updateOrgHandler } from '../handlers/UpdateOrgHandler.js';
import {
    CreateOrgBodySchema,
    ListOrgsResponseSchema,
    OrgResponseSchema,
    UpdateOrgBodySchema
} from '../org.types.js';

export const orgRoutes: RouteOptions[] = [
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
