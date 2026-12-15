import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import {
    CreateRunbookBodySchema,
    ExecuteRunbookBodySchema,
    ExecuteRunbookResponseSchema,
    ListRunbooksQuerySchema,
    ListRunbooksResponseSchema,
    RunbookIdParamSchema,
    RunbookResponseSchema,
    UpdateRunbookBodySchema
} from './runbook.types.js';
import { authenticateUserMiddleware } from '../../middleware/authenticateUserMiddleware.js';
import { checkAccessMiddleware } from '../../middleware/checkAccessMiddleware.js';
import { AccessLevelEnum, ResourceEnum, SuccessMessageResultSchema } from '../../types/common.js';
import { listRunbooksHandler } from './handlers/ListRunbookHandler.js';
import { createRunbookHandler } from './handlers/CreateRunbookHandler.js';
import { getRunbookHandler } from './handlers/GetRunbookHandler.js';
import { updateRunbookHandler } from './handlers/UpdateRunbookHandler.js';
import { deleteRunbookHandler } from './handlers/DeleteRunbookHandler.js';
import { executeRunbookHandler } from './handlers/ExecuteRunbookHandler.js';

const runbookRoutes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/',
        schema: {
            querystring: ListRunbooksQuerySchema,
            response: {
                200: ListRunbooksResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.RUNBOOKS)
        ],
        handler: listRunbooksHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/',
        schema: {
            body: CreateRunbookBodySchema,
            response: {
                201: RunbookResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.CREATE, ResourceEnum.RUNBOOKS)
        ],
        handler: createRunbookHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/:runbookId',
        schema: {
            params: RunbookIdParamSchema,
            response: {
                200: RunbookResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.RUNBOOKS)
        ],
        handler: getRunbookHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/:runbookId',
        schema: {
            params: RunbookIdParamSchema,
            body: UpdateRunbookBodySchema,
            response: {
                200: RunbookResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.UPDATE, ResourceEnum.RUNBOOKS)
        ],
        handler: updateRunbookHandler
    },
    {
        method: 'DELETE' as HTTPMethods,
        url: '/:runbookId',
        schema: {
            params: RunbookIdParamSchema,
            response: {
                200: SuccessMessageResultSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.DELETE, ResourceEnum.RUNBOOKS)
        ],
        handler: deleteRunbookHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/:runbookId/execute',
        schema: {
            params: RunbookIdParamSchema,
            body: ExecuteRunbookBodySchema,
            response: {
                200: ExecuteRunbookResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.UPDATE, ResourceEnum.RUNBOOKS)
        ],
        handler: executeRunbookHandler
    }
];

export const runbookRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    runbookRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};