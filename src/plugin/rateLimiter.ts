import fp from 'fastify-plugin';
import rateLimit from '@fastify/rate-limit';
import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ErrorCodeEnum } from '../types/common.js';
import { GLOBAL_RATE_LIMIT_MAX, GLOBAL_RATE_LIMIT_WINDOW } from '../types/constants.js';
import { AppError } from '../utils/common.js';

const rateLimiterPlugin: FastifyPluginAsync = async (server: FastifyInstance) => {
    await server.register(rateLimit, {
        global: true,
        max: GLOBAL_RATE_LIMIT_MAX,
        timeWindow: GLOBAL_RATE_LIMIT_WINDOW,
        skipOnError: true,
        redis: server.redis ?? undefined,
        nameSpace: 'ratelimit:',
        allowList: (request) => {
            const path = request.url.split('?')[0];
            return path === '/health' || path.startsWith('/docs') || path.startsWith('/admin/queues');
        },
        errorResponseBuilder: (_request, context) => {
            return new AppError(
                `Rate limit exceeded. Try again in ${context.after}.`,
                context.statusCode,
                ErrorCodeEnum.RATE_LIMIT_EXCEEDED
            );
        }
    });
};

export default fp(rateLimiterPlugin);