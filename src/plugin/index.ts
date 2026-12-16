import { FastifyInstance } from 'fastify';
import { NodeEnvEnum, SystemRoleEnum } from '../types/common.js';
import sensible from '@fastify/sensible';
import fastifyJwt from '@fastify/jwt';
import cors from '@fastify/cors';
import mainRouter from '../router.js';
import configPlugin from './config.js';
import reportWorkerPlugin from './reportWorkerPlugin.js';
import cryptoPlugin from './crypto.js';
import dbConnector from './dbConnector.js';
import rateLimiterPlugin from './rateLimiter.js';
import swaggerPlugin from './swagger.js';
import { closeDatabases } from '../data/initializeDatabases.js';

const corsWhiteList = [
    'http://localhost:3000',
    'https://localhost:3000'
];

const registerPlugins = async (server: FastifyInstance) => {
    server.log.debug('Starting plugin registration');
    try {
        await server.register(configPlugin);
        server.log.debug('Registered config plugin');

        server.decorateRequest('curUser', null);
        server.decorateRequest('orgId', null);
        server.decorateRequest('orgRole', null);
        await server.register(sensible);

        await server.register(dbConnector);
        server.log.debug('Registered db connector plugin.');

        await server.register(reportWorkerPlugin);
        server.log.debug('Registered queue worker plugin.');

        await server.register(cors, {
            origin: corsWhiteList,
            credentials: true
        });

        await server.register(rateLimiterPlugin);
        await server.register(swaggerPlugin);
        await server.register(cryptoPlugin);

        await server.register(fastifyJwt, {
            secret: server.config.JWT_SECRET
        });

        await server.register(mainRouter);

        if(server.config.NODE_ENV !== NodeEnvEnum.PRODUCTION) {
            const { default: bullBoardPlugin } = await import('./bullBoard.js');
            await server.register(bullBoardPlugin);
        }
    } catch(error) {
        server.log.error(error, 'Failed to register plugins. Stopping the server.');

        await server.close();
        await closeDatabases(server);
        process.exit(1);
    }
};

export type TJwtPayload = {
    sub: string;
    email: string;
    systemRole: SystemRoleEnum;
    sid: string;
    jti: string;
    iat?: number;
    exp?: number;
};

declare module '@fastify/jwt' {
    interface FastifyJWT {
        payload: TJwtPayload;
        user: TJwtPayload;
    }
}

export default registerPlugins;