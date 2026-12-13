import { FastifyInstance, FastifyPluginAsync, RouteOptions } from 'fastify';
import { authRoutes } from './routes/authRoutes.js';

export const authRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    authRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};