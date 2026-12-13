import { HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../../middleware/authenticateUserMiddleware.js';
import { checkAccessMiddleware } from '../../../middleware/checkAccessMiddleware.js';
import {
    AccessLevelEnum,
    ResourceEnum,
    ServiceIdParamSchema,
    SuccessMessageResultSchema
} from '../../../types/common.js';
import { createServiceHandler } from '../handlers/CreateServiceHandler.js';
import { deleteServiceHandler } from '../handlers/DeleteServiceHandler.js';
import { getServiceHandler } from '../handlers/GetServiceHandler.js';
import { listServicesHandler } from '../handlers/ListServicesHandler.js';
import { updateServiceHandler } from '../handlers/UpdateServiceHandler.js';
import {
    CreateServiceBodySchema,
    ListServicesQuerySchema,
    ListServicesResponseSchema,
    ServiceResponseSchema,
    UpdateServiceBodySchema
} from '../service.types.js';

export const serviceRoutes: RouteOptions[] = [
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
