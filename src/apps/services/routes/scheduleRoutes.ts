import { HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../../middleware/authenticateUserMiddleware.js';
import { checkAccessMiddleware } from '../../../middleware/checkAccessMiddleware.js';
import {
    AccessLevelEnum,
    PaginationQuerySchema,
    ResourceEnum,
    ServiceIdParamSchema,
    SuccessMessageResultSchema
} from '../../../types/common.js';
import { createScheduleHandler } from '../handlers/CreateScheduleHandler.js';
import { deleteScheduleHandler } from '../handlers/DeleteScheduleHandler.js';
import { getCurrentOnCallHandler } from '../handlers/GetCurrentOnCallHandler.js';
import { listSchedulesHandler } from '../handlers/ListSchedulesHandler.js';
import { updateScheduleHandler } from '../handlers/UpdateScheduleHandler.js';
import {
    CreateScheduleBodySchema,
    CurrentOnCallResponseSchema,
    ListSchedulesResponseSchema,
    ScheduleResponseSchema,
    ServiceScheduleParamSchema,
    UpdateScheduleBodySchema
} from '../service.types.js';

export const scheduleRoutes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/:serviceId/schedules',
        schema: {
            params: ServiceIdParamSchema,
            querystring: PaginationQuerySchema,
            response: {
                200: ListSchedulesResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.SCHEDULES)
        ],
        handler: listSchedulesHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/:serviceId/schedules/on-call',
        schema: {
            params: ServiceIdParamSchema,
            response: {
                200: CurrentOnCallResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.SCHEDULES)
        ],
        handler: getCurrentOnCallHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/:serviceId/schedules',
        schema: {
            params: ServiceIdParamSchema,
            body: CreateScheduleBodySchema,
            response: {
                201: ScheduleResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.CREATE, ResourceEnum.SCHEDULES)
        ],
        handler: createScheduleHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/:serviceId/schedules/:scheduleId',
        schema: {
            params: ServiceScheduleParamSchema,
            body: UpdateScheduleBodySchema,
            response: {
                200: ScheduleResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.UPDATE, ResourceEnum.SCHEDULES)
        ],
        handler: updateScheduleHandler
    },
    {
        method: 'DELETE' as HTTPMethods,
        url: '/:serviceId/schedules/:scheduleId',
        schema: {
            params: ServiceScheduleParamSchema,
            response: {
                200: SuccessMessageResultSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.DELETE, ResourceEnum.SCHEDULES)
        ],
        handler: deleteScheduleHandler
    }
];
