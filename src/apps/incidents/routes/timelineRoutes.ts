import { HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../../middleware/authenticateUserMiddleware.js';
import { checkAccessMiddleware } from '../../../middleware/checkAccessMiddleware.js';
import {
    AccessLevelEnum,
    IncidentIdParamSchema,
    ResourceEnum
} from '../../../types/common.js';
import { addTimelineEntryHandler } from '../handlers/AddTimelineEntryHandler.js';
import { deleteTimelineEntryHandler } from '../handlers/DeleteTimelineEntryHandler.js';
import { listTimelinesHandler } from '../handlers/ListTimelinesHandler.js';
import { updateTimelineEntryHandler } from '../handlers/UpdateTimelineEntryHandler.js';
import {
    AddTimelineEntryBodySchema,
    TimelineEntryParamSchema,
    TimelineResponseSchema,
    UpdateTimelineEntryBodySchema
} from '../incident.types.js';

export const timelineRoutes: RouteOptions[] = [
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
