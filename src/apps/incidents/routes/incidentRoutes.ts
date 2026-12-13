import { HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../../middleware/authenticateUserMiddleware.js';
import { checkAccessMiddleware } from '../../../middleware/checkAccessMiddleware.js';
import {
    AccessLevelEnum,
    IncidentIdParamSchema,
    ResourceEnum,
    SuccessMessageResultSchema
} from '../../../types/common.js';
import { acknowledgeIncidentHandler } from '../handlers/AcknowledgeIncidentHandler.js';
import { createIncidentHandler } from '../handlers/CreateIncidentHandler.js';
import { deleteIncidentHandler } from '../handlers/DeleteIncidentHandler.js';
import { forceCloseIncidentHandler } from '../handlers/ForceCloseIncidentHandler.js';
import { getIncidentHandler } from '../handlers/GetIncidentHandler.js';
import { listIncidentsHandler } from '../handlers/ListIncidentsHandler.js';
import { resolveIncidentHandler } from '../handlers/ResolveIncidentHandler.js';
import { updateIncidentHandler } from '../handlers/UpdateIncidentHandler.js';
import {
    CreateIncidentBodySchema,
    CreateIncidentResponseSchema,
    IncidentActionBodySchema,
    IncidentDetailResponseSchema,
    IncidentResponseSchema,
    ListIncidentsQuerySchema,
    ListIncidentsResponseSchema,
    UpdateIncidentBodySchema
} from '../incident.types.js';

export const incidentRoutes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/',
        schema: {
            querystring: ListIncidentsQuerySchema,
            response: {
                200: ListIncidentsResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.INCIDENTS)
        ],
        handler: listIncidentsHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/',
        schema: {
            body: CreateIncidentBodySchema,
            response: {
                200: CreateIncidentResponseSchema,
                201: CreateIncidentResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.CREATE, ResourceEnum.INCIDENTS)
        ],
        handler: createIncidentHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/:incidentId',
        schema: {
            params: IncidentIdParamSchema,
            response: {
                200: IncidentDetailResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.INCIDENTS)
        ],
        handler: getIncidentHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/:incidentId',
        schema: {
            params: IncidentIdParamSchema,
            body: UpdateIncidentBodySchema,
            response: {
                200: IncidentResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.UPDATE, ResourceEnum.INCIDENTS)
        ],
        handler: updateIncidentHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/:incidentId/acknowledge',
        schema: {
            params: IncidentIdParamSchema,
            response: {
                200: IncidentResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.UPDATE, ResourceEnum.INCIDENTS)
        ],
        handler: acknowledgeIncidentHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/:incidentId/resolve',
        schema: {
            params: IncidentIdParamSchema,
            body: IncidentActionBodySchema,
            response: {
                200: IncidentResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.UPDATE, ResourceEnum.INCIDENTS)
        ],
        handler: resolveIncidentHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/:incidentId/force-close',
        schema: {
            params: IncidentIdParamSchema,
            body: IncidentActionBodySchema,
            response: {
                200: IncidentResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.DELETE, ResourceEnum.INCIDENTS)
        ],
        handler: forceCloseIncidentHandler
    },
    {
        method: 'DELETE' as HTTPMethods,
        url: '/:incidentId',
        schema: {
            params: IncidentIdParamSchema,
            response: {
                200: SuccessMessageResultSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.DELETE, ResourceEnum.INCIDENTS)
        ],
        handler: deleteIncidentHandler
    }
];
