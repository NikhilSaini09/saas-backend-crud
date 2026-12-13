import { FastifyInstance, FastifyPluginAsync, RouteOptions } from 'fastify';
import { incidentRoutes } from './routes/incidentRoutes.js';
import { timelineRoutes } from './routes/timelineRoutes.js';

const routes: RouteOptions[] = [
    ...incidentRoutes,
    ...timelineRoutes
];

export const incidentRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    routes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};
