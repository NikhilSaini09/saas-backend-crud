import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import { listUsers } from './handlers/ListUsersHandler.js';
import { ListUsersResponseSchema } from './admin.types.js';
import { checkSuperAdminMiddleware } from '../../middleware/checkSuperAdmin.js';
import { authenticateUserMiddleware } from '../../middleware/authenticateUserMiddleware.js';

const adminRoutes: RouteOptions[] = [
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
    }
];

export const adminRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    adminRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};