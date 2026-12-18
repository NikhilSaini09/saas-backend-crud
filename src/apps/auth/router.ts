import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import {
    LoginBodySchema,
    AuthTokenResultSchema,
    RefreshBodySchema,
    RegisterBodySchema,
    MyProfileResultSchema
} from './auth.types.js';
import { loginHandler } from './handlers/LoginHandler.js';
import { refreshHandler } from './handlers/RefreshHandler.js';
import { registerHandler } from './handlers/RegisterHandler.js';
import { SuccessMessageResultSchema } from '../../types/common.js';
import { authenticateUserMiddleware } from '../../middleware/authenticateUserMiddleware.js';
import { logoutHandler } from './handlers/LogoutHandler.js';
import { myProfileHandler } from './handlers/MyProfileHandler.js';
import { AUTH_RATE_LIMIT_MAX, AUTH_RATE_LIMIT_WINDOW } from '../../types/constants.js';

const authRoutes: RouteOptions[] = [
    {
        method: 'POST' as HTTPMethods,
        url: '/register',
        config: {
            rateLimit: {
                max: AUTH_RATE_LIMIT_MAX,
                timeWindow: AUTH_RATE_LIMIT_WINDOW
            }
        },
        schema: {
            body: RegisterBodySchema,
            response: {
                201: AuthTokenResultSchema
            }
        },
        preHandler: [],
        handler: registerHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/login',
        config: {
            rateLimit: {
                max: AUTH_RATE_LIMIT_MAX,
                timeWindow: AUTH_RATE_LIMIT_WINDOW
            }
        },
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
        url: '/refresh-token',
        config: {
            rateLimit: {
                max: AUTH_RATE_LIMIT_MAX,
                timeWindow: AUTH_RATE_LIMIT_WINDOW
            }
        },
        schema: {
            body: RefreshBodySchema,
            response: {
                200: AuthTokenResultSchema
            }
        },
        preHandler: [],
        handler: refreshHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/logout',
        schema: {
            response: {
                200: SuccessMessageResultSchema
            }
        },
        preHandler: [authenticateUserMiddleware],
        handler: logoutHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/me',
        schema: {
            response: {
                200: MyProfileResultSchema
            }
        },
        preHandler: [authenticateUserMiddleware],
        handler: myProfileHandler
    }
];

export const authRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    authRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};