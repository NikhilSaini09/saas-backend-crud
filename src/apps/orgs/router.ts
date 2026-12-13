import { FastifyInstance, FastifyPluginAsync, RouteOptions } from 'fastify';
import { memberRoutes } from './routes/memberRoutes.js';
import { orgRoutes } from './routes/orgRoutes.js';

const routes: RouteOptions[] = [
    ...orgRoutes,
    ...memberRoutes
];

export const orgRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    routes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};
