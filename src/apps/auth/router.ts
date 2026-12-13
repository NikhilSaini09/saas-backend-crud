import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import { listUsers } from './handlers/ListUsersHandler.js';
import { authenticateUserMiddleware } from '../../middleware/authenticateUserMiddleware.js';
import { ListUsersResponseSchema, LoginBodySchema, AuthTokenResultSchema, RefreshBodySchema } from './auth.types.js';
import { loginHandler } from './handlers/LoginHandler.js';
import { refreshHandler } from './handlers/RefreshHandler.js';

const authRoutes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/',
        schema: {
            response: {
                200: ListUsersResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware],
        handler: listUsers
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/login',
        schema: {
            body: LoginBodySchema,
            response: {
                200: AuthTokenResultSchema
            }
        },
        preHandler: [],
        handler: loginHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/refresh-token/',
        schema: {
            body: RefreshBodySchema,
            response: {
                200: AuthTokenResultSchema
            }
        },
        preHandler: [],
        handler: refreshHandler
    }
];

export const authRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    authRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};