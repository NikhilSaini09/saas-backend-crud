import { HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../../middleware/authenticateUserMiddleware.js';
import { SuccessMessageResultSchema } from '../../../types/common.js';
import {
    AuthTokenResultSchema,
    LoginBodySchema,
    MeResultSchema,
    RefreshBodySchema,
    RegisterBodySchema
} from '../auth.types.js';
import { loginHandler } from '../handlers/LoginHandler.js';
import { logoutHandler } from '../handlers/LogoutHandler.js';
import { meHandler } from '../handlers/MeHandler.js';
import { refreshHandler } from '../handlers/RefreshHandler.js';
import { registerHandler } from '../handlers/RegisterHandler.js';

export const authRoutes: RouteOptions[] = [
    {
        method: 'POST' as HTTPMethods,
        url: '/register',
        config: {
            rateLimit: {
                max: 10,
                timeWindow: '1 minute'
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
                max: 10,
                timeWindow: '1 minute'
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
        url: '/refresh-token/',
        config: {
            rateLimit: {
                max: 20,
                timeWindow: '1 minute'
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
                200: MeResultSchema
            }
        },
        preHandler: [authenticateUserMiddleware],
        handler: meHandler
    }
];
