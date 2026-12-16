import mongoose from 'mongoose';
import type { FastifyInstance } from 'fastify';
import { NodeEnvEnum } from '../types/common.js';
import { PrismaClient } from './models/prisma/generated/prisma-client-auth/index.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { redisConfig } from '../plugin/config.js';
import { cacheService } from '../infra/cache/CacheService.js';

let authPostgresPrismaClient: PrismaClient | null = null;

export async function initializeDatabases(server: FastifyInstance): Promise<void> {
    if(!server) {
        throw new Error('Server is not initialized.');
    }

    const prismaLogs: ('query' | 'info' | 'warn' | 'error')[] =
        server.config.NODE_ENV === NodeEnvEnum.DEVELOPMENT
            ? ['query', 'error', 'warn', 'info']
            : ['error', 'warn'];
    if(!authPostgresPrismaClient) {
        const adapter = new PrismaPg({
            connectionString: process.env.POSTGRES_DB_URL!,
        });

        authPostgresPrismaClient = new PrismaClient({
            adapter,
            log: prismaLogs,
        });
    }

    try {
        await authPostgresPrismaClient.$connect();
        server.log.info('Prisma connected.');

        await mongoose.connect(server.config.MONGODB_URL, {
            dbName: server.config.MONGODB_NAME
        });
        server.log.info('MongoDb server connected.');
    } catch(error) {
        server.log.error(error, 'Error in initialize database function.');
        throw error;
    }

    try {
        server.log.info(
            { host: redisConfig.host, port: redisConfig.port },
            'Initializing Redis cache connection.'
        );
        await cacheService.connect(redisConfig);
        server.decorate('redis', cacheService.getClient());
    } catch(error) {
        server.decorate('redis', null);
        server.log.warn(error, 'Redis connection failed, continuing without cache.');
    }
}

export async function closeDatabases(server: FastifyInstance): Promise<void> {
    try {
        const disconnects: Promise<unknown>[] = [
            mongoose.disconnect(),
            cacheService.disconnect()
        ];

        if(authPostgresPrismaClient) {
            disconnects.push(authPostgresPrismaClient.$disconnect());
            authPostgresPrismaClient = null;
        }

        await Promise.allSettled(disconnects);
        server.log.info('Databases and Redis connections closed.');
    } catch(error) {
        server.log.error(error, 'Error while closing databases.');
    }
}

export function getAuthPostgresPrismaClient(): PrismaClient {
    if(!authPostgresPrismaClient) {
        throw new Error('Auth postgres database is not initialized.');
    }
    return authPostgresPrismaClient;
}