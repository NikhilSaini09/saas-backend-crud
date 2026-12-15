import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import {
    AccessLevelEnum,
    PaginationQuerySchema,
    ResourceEnum,
    ServiceIdParamSchema,
    SuccessMessageResultSchema
} from '../../types/common.js';
import {
    CreateScheduleBodySchema,
    CreateServiceBodySchema,
    CurrentOnCallResponseSchema,
    ListSchedulesResponseSchema,
    ListServicesQuerySchema,
    ListServicesResponseSchema,
    ScheduleResponseSchema,
    ServiceResponseSchema,
    ServiceScheduleParamSchema,
    UpdateScheduleBodySchema,
    UpdateServiceBodySchema
} from './service.types.js';
import { authenticateUserMiddleware } from '../../middleware/authenticateUserMiddleware.js';
import { checkAccessMiddleware } from '../../middleware/checkAccessMiddleware.js';
import { listSchedulesHandler } from './handlers/ListSchedulesHandler.js';
import { getCurrentOnCallHandler } from './handlers/GetCurrentOnCallHandler.js';
import { createScheduleHandler } from './handlers/CreateScheduleHandler.js';
import { updateScheduleHandler } from './handlers/UpdateScheduleHandler.js';
import { deleteScheduleHandler } from './handlers/DeleteScheduleHandler.js';
import { listServicesHandler } from './handlers/ListServicesHandler.js';
import { createServiceHandler } from './handlers/CreateServiceHandler.js';
import { getServiceHandler } from './handlers/GetServiceHandler.js';
import { updateServiceHandler } from './handlers/UpdateServiceHandler.js';
import { deleteServiceHandler } from './handlers/DeleteServiceHandler.js';

const routes: RouteOptions[] = [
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
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/',
        schema: {
            querystring: ListServicesQuerySchema,
            response: {
                200: ListServicesResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.SERVICES)
        ],
        handler: listServicesHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/',
        schema: {
            body: CreateServiceBodySchema,
            response: {
                201: ServiceResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.CREATE, ResourceEnum.SERVICES)
        ],
        handler: createServiceHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/:serviceId',
        schema: {
            params: ServiceIdParamSchema,
            response: {
                200: ServiceResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.SERVICES)
        ],
        handler: getServiceHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/:serviceId',
        schema: {
            params: ServiceIdParamSchema,
            body: UpdateServiceBodySchema,
            response: {
                200: ServiceResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.UPDATE, ResourceEnum.SERVICES)
        ],
        handler: updateServiceHandler
    },
    {
        method: 'DELETE' as HTTPMethods,
        url: '/:serviceId',
        schema: {
            params: ServiceIdParamSchema,
            response: {
                200: SuccessMessageResultSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.DELETE, ResourceEnum.SERVICES)
        ],
        handler: deleteServiceHandler
    }
];

export const serviceRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    routes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};