import { HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../../middleware/authenticateUserMiddleware.js';
import { checkSuperAdminMiddleware } from '../../../middleware/checkSuperAdmin.js';
import {
    AdminUserActionResponseSchema,
    DeactivateUserBodySchema,
    ListUsersResponseSchema,
    UserIdParamSchema
} from '../admin.types.js';
import { deactivateUserHandler } from '../handlers/DeactivateUserHandler.js';
import { listUsers } from '../handlers/ListUsersHandler.js';

export const userAdminRoutes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/users',
        schema: {
            response: {
                200: ListUsersResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: listUsers
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/users/:userId/deactivate',
        schema: {
            params: UserIdParamSchema,
            body: DeactivateUserBodySchema,
            response: {
                200: AdminUserActionResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: deactivateUserHandler
    }
];
