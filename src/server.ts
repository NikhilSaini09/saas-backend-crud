import Fastify, { FastifyBaseLogger, FastifyInstance, LogController } from 'fastify';
import registerPlugins from './plugin/index.js';
import { NodeEnvEnum } from './types/common.js';
import { appLogger } from './logger.js';

let serverInstance: FastifyInstance | null = null;
const nodeEnv = process.env.NODE_ENV || NodeEnvEnum.DEVELOPMENT;

export const buildServer = async (): Promise<FastifyInstance> => {
    if(serverInstance) {
        return serverInstance;
    }

    const server = Fastify({
        loggerInstance: appLogger as FastifyBaseLogger,
        routerOptions: {
            ignoreTrailingSlash: true
        },
        logController: new LogController({
            disableRequestLogging: nodeEnv === NodeEnvEnum.PRODUCTION || nodeEnv === NodeEnvEnum.STAGING,
        })
    });

    await registerPlugins(server);

    serverInstance = server;
    return serverInstance;
}