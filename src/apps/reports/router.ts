import { FastifyInstance, FastifyPluginAsync, RouteOptions } from 'fastify';
import { reportRoutes } from './routes/reportRoutes.js';

export const reportRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    reportRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};
