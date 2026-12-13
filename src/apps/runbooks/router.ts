import { FastifyInstance, FastifyPluginAsync, RouteOptions } from 'fastify';
import { runbookRoutes } from './routes/runbookRoutes.js';

export const runbookRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    runbookRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};
