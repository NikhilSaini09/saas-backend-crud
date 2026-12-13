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
