import { RouteOptions, HTTPMethods, FastifyPluginAsync, FastifyInstance, FastifyRequest } from 'fastify';
import { HealthResponseSchema, EchoBodySchema, EchoReturnSchema, TEchoBody, TEchoReturn, THealthResponse } from './types/healthTypes.js';
import { authenticateUserMiddleware } from './middleware/authenticateUserMiddleware.js';

const healthRoutes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/health',
        schema: {
            response: {
                200: HealthResponseSchema
            }
        },
        preHandler: [],
        handler: async () => {
            return {
                status: 'ok' as const,
                timestamp: new Date().toISOString(),
                uptime: process.uptime()
            } as THealthResponse;
        }
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/api/echo',
        schema: {
            body: EchoBodySchema,
            response: {
                200: EchoReturnSchema
            }
        },
        preHandler: [authenticateUserMiddleware],
        handler: async (request: FastifyRequest) => {
            const { message, count = 1 } = request.body as TEchoBody;
            return { received: message, count } as TEchoReturn;
        }
    }
];

export const healthRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    healthRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};