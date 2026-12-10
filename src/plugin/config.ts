import fp from 'fastify-plugin';
import { Ajv } from 'ajv';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { Type, Static } from 'typebox';
import type { Redis } from 'ioredis';
import { NodeEnvEnum, TUser } from '../types/common.js';

const ajv = new Ajv({
    allErrors: true,
    removeAdditional: true,
    useDefaults: true,
    coerceTypes: true,
    allowUnionTypes: true
});

const ConfigSchema = Type.Object(
    {
        PORT: Type.Integer({ minimum: 1, maximum: 65535 }),
        HOST: Type.String({ minLength: 1 }),
        NODE_ENV: Type.Enum(NodeEnvEnum, { default: NodeEnvEnum.DEVELOPMENT }),
        REDIS_HOST: Type.String({ minLength: 1 }),
        REDIS_PORT: Type.Integer({ minimum: 1, maximum: 65535 }),
        REDIS_PASSWORD: Type.String({ default: '' }),
        REDIS_RETRY_IN_MILLISECONDS: Type.Integer({ minimum: 100, default: 2000 }),
        ENCRYPTION_SECRET: Type.String({ minLength: 8 }),
        JWT_SECRET: Type.String({ minLength: 8 }),
        MONGODB_URL: Type.String({ minLength: 1 }),
        MONGODB_NAME: Type.String({ minLength: 1 }),
        POSTGRES_DB_URL: Type.String({ minLength: 1 })
    },
    {
        additionalProperties: false
    }
);
type TConfigSchema = Static<typeof ConfigSchema>;

// Validate a shallow copy so AJV's removeAdditional strips non-config vars from
// processConfig without deleting PATH, HOME, or runtime vars from process.env.
const envSnapshot: Record<string, unknown> = { ...process.env };
const validate = ajv.compile(ConfigSchema);
const valid = validate(envSnapshot);

if(!valid) {
    throw new Error(`Config Validation failed - ${JSON.stringify(validate.errors, null, 2)}`);
}

export const processConfig: TConfigSchema = envSnapshot as TConfigSchema;

export const redisConfig = {
    host: processConfig.REDIS_HOST || 'redis',
    port: Number(processConfig.REDIS_PORT),
    ...(processConfig.REDIS_PASSWORD ? { password: processConfig.REDIS_PASSWORD } : {})
};

export const bullmqRedisConfig = {
    ...redisConfig,
    maxRetriesPerRequest: null
};

const configPlugin: FastifyPluginAsync = async (server: FastifyInstance) => {
    server.decorate('config', processConfig);
};

declare module 'fastify' {
    interface FastifyInstance {
        config: TConfigSchema;
        redis: Redis | null;
    }

    interface FastifyRequest {
        curUser: TUser | null;
    }
}

export default fp(configPlugin);