import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import { listUsers } from './handlers/ListUsersHandler.js';
import { loginHandler } from './handlers/LoginHandler.js';
import { refreshHandler } from './handlers/RefreshHandler.js';
import {
    AuthTokenResultSchema,
    LoginBodySchema,
    RefreshBodySchema
} from './auth.types.js';
import { authenticateUserMiddleware } from '../../middleware/authenticateUserMiddleware.js';

const authRoutes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/',
        schema: {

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
        url: '/refresh',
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