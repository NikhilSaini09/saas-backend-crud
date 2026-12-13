import { FastifyInstance, FastifyPluginAsync, RouteOptions } from 'fastify';
import { scheduleRoutes } from './routes/scheduleRoutes.js';
import { serviceRoutes } from './routes/serviceRoutes.js';

const routes: RouteOptions[] = [
    ...serviceRoutes,
    ...scheduleRoutes
];

export const serviceRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    routes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};
