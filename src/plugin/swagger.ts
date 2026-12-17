import fp from 'fastify-plugin';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { FastifyInstance, FastifyPluginAsync, FastifySchema } from 'fastify';
import { SWAGGER_PUBLIC_PATHS } from '../types/constants.js';

const inferTagFromUrl = (url: string): string => {
    if(url.startsWith('/api/auth/')) return 'Auth';
    if(url.startsWith('/api/admin/')) return 'Admin';
    if(url.startsWith('/api/orgs/')) return 'Organisations & Members';
    if(url.startsWith('/api/services/')) return 'Services & Schedules';
    if(url.startsWith('/api/incidents/')) return 'Incidents & Timelines';
    if(url.startsWith('/api/runbooks/')) return 'Runbooks';
    if(url.startsWith('/api/reports/')) return 'Reports';
    if(url.startsWith('/api/csv/')) return 'CSV';
    return 'Health';
};

// http://localhost:4000/docs    - http://localhost:4000/docs/json
const swaggerPlugin: FastifyPluginAsync = async (server: FastifyInstance) => {
    await server.register(swagger, {
        openapi: {
            openapi: '3.0.3',
            info: {
                title: 'Respo Incident & RBAC API',
                description: 'Incident Management, On-Call Schedules, Runbooks, Audit Logging, and RBAC backend powered by Fastify, TypeBox, Prisma (PostgreSQL), Mongoose (MongoDB), Redis, and BullMQ.',
                version: '1.0.0'
            },
            tags: [
                { name: 'Health', description: 'Service liveness and authenticated echo checks' },
                { name: 'Auth', description: 'Registration, login, AES-GCM encrypted JWT + refresh token rotation, and logout' },
                { name: 'Admin', description: 'Super Admin platform management, audit logs, and security alerts' },
                { name: 'Organisations & Members', description: 'Multi-tenant organisations, memberships, and tenant audit logs' },
                { name: 'Services & Schedules', description: 'Service catalog and on-call responder rotation schedules' },
                { name: 'Incidents & Timelines', description: 'Incident alerting, deduplication, lifecycle transitions, and Mongo timelines' },
                { name: 'Runbooks', description: 'Operational runbooks and incident timeline execution tracking' },
                { name: 'Reports', description: 'BullMQ async summary report jobs and Redis cached aggregations' },
                { name: 'CSV', description: 'Async huge CSV streaming downloads and batch-sampled user imports via BullMQ' }
            ],
            components: {
                securitySchemes: {
                    bearerAuth: {
                        type: 'http',
                        scheme: 'bearer',
                        bearerFormat: 'Encrypted-JWT',
                        description: 'Paste the `result.accessToken` returned from /api/auth/v1/login'
                    }
                }
            }
        },
        transform: ({ schema, url }) => {
            const transformedSchema: FastifySchema = schema ? { ...schema } : {};

            if(url.startsWith('/admin/queues')) {
                transformedSchema.hide = true;
                return { schema: transformedSchema, url };
            }

            if(!transformedSchema.tags) {
                transformedSchema.tags = [inferTagFromUrl(url)];
            }

            if(transformedSchema.security === undefined) {
                transformedSchema.security = SWAGGER_PUBLIC_PATHS.has(url) ? [] : [{ bearerAuth: [] }];
            }

            return { schema: transformedSchema, url };
        }
    });

    await server.register(swaggerUi, {
        routePrefix: '/docs',
        uiConfig: {
            docExpansion: 'list',
            deepLinking: true,
            persistAuthorization: true
        }
    });
};

export default fp(swaggerPlugin);