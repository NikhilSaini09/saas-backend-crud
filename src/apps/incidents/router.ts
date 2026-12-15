import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import {
    AddTimelineEntryBodySchema,
    CreateIncidentBodySchema,
    CreateIncidentResponseSchema,
    IncidentActionBodySchema,
    IncidentDetailResponseSchema,
    IncidentResponseSchema,
    ListIncidentsQuerySchema,
    ListIncidentsResponseSchema,
    TimelineEntryParamSchema,
    TimelineResponseSchema,
    UpdateIncidentBodySchema,
    UpdateTimelineEntryBodySchema
} from './incident.types.js';
import { authenticateUserMiddleware } from '../../middleware/authenticateUserMiddleware.js';
import { checkAccessMiddleware } from '../../middleware/checkAccessMiddleware.js';
import { AccessLevelEnum, IncidentIdParamSchema, ResourceEnum, SuccessMessageResultSchema } from '../../types/common.js';
import { listIncidentsHandler } from './handlers/ListIncidentHandler.js';
import { createIncidentHandler } from './handlers/CreateIncidentHandler.js';
import { getIncidentHandler } from './handlers/GetIncidentHandler.js';
import { updateIncidentHandler } from './handlers/UpdateIncidentHandler.js';
import { acknowledgeIncidentHandler } from './handlers/AcknowledgeIncidentHandler.js';
import { resolveIncidentHandler } from './handlers/ResolveIncidentHandler.js';
import { forceCloseIncidentHandler } from './handlers/ForceCloseIncidentHandler.js';
import { deleteIncidentHandler } from './handlers/DeleteIncidentHandler.js';
import { listTimelinesHandler } from './handlers/ListTimelinesHandler.js';
import { addTimelineEntryHandler } from './handlers/AddTimelineEntryHandler.js';
import { updateTimelineEntryHandler } from './handlers/UpdateTimelineEntryHandler.js';
import { deleteTimelineEntryHandler } from './handlers/DeleteTimelineEntryHandler.js';

const routes: RouteOptions[] = [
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
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/:incidentId/timelines',
        schema: {
            params: IncidentIdParamSchema,
            response: {
                200: TimelineResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.TIMELINES)
        ],
        handler: listTimelinesHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/:incidentId/timelines',
        schema: {
            params: IncidentIdParamSchema,
            body: AddTimelineEntryBodySchema,
            response: {
                201: TimelineResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.CREATE, ResourceEnum.TIMELINES)
        ],
        handler: addTimelineEntryHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/:incidentId/timelines/:entryId',
        schema: {
            params: TimelineEntryParamSchema,
            body: UpdateTimelineEntryBodySchema,
            response: {
                200: TimelineResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.UPDATE, ResourceEnum.TIMELINES)
        ],
        handler: updateTimelineEntryHandler
    },
    {
        method: 'DELETE' as HTTPMethods,
        url: '/:incidentId/timelines/:entryId',
        schema: {
            params: TimelineEntryParamSchema,
            response: {
                200: TimelineResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.DELETE, ResourceEnum.TIMELINES)
        ],
        handler: deleteTimelineEntryHandler
    }
];

export const incidentRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    routes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};