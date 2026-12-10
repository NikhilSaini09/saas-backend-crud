import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import { listUsers } from './handlers/ListUsersHandler.js';
import { loginHandler } from './handlers/LoginHandler.js';
import { LoginBodySchema, LoginResponseSchema } from './auth.types.js';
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
                200: LoginResponseSchema
            }
        },
        preHandler: [],
        handler: loginHandler
    }
];

export const authRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    authRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};