import { FastifyInstance, FastifyPluginAsync, RouteOptions } from 'fastify';
import { observabilityAdminRoutes } from './routes/observabilityAdminRoutes.js';
import { orgAdminRoutes } from './routes/orgAdminRoutes.js';
import { userAdminRoutes } from './routes/userAdminRoutes.js';

const adminRoutes: RouteOptions[] = [
    ...userAdminRoutes,
    ...orgAdminRoutes,
    ...observabilityAdminRoutes
];

export const adminRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    adminRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};