import { FastifyReply, FastifyRequest } from 'fastify';
import { appLogger } from '../logger.js';
import { TAny, TUser } from '../types/common.js';
import { TAuditLogEntry } from '../apps/admin/admin.types.js';
import { RequestHeadersEnum } from '../data/data.types.js';

export const auditTrailMiddleware = async (
    request: FastifyRequest,
    reply: FastifyReply
): Promise<void> => {
    try {
        const cleanUrl = request.url.split('?')[0];
        if(cleanUrl === '/health' || !request.curUser) {
            return;
        }

        const user = request.curUser as TUser;
        const contentType = request.headers['content-type'] || '';
        const updateObject: TAny = contentType.includes('application/json') && request.body ? request.body : {};

        if(updateObject?.passwordHash) {
            updateObject.passwordHash = '**********';
        }
        
        const auditLog: TAuditLogEntry = {
            ipAddress: request.ip,
            userAgent: request.headers[RequestHeadersEnum.USER_AGENT],
            host: request.headers[RequestHeadersEnum.HOST],
            userId: user.id,
            method: request.method,
            path: request.routeOptions?.url || cleanUrl,
            url: request.url,
            orgId: null,
            contentType,
            updateObject,
            responseStatusCode: reply?.statusCode,
            requestTimeStamp: new Date(),
            responseTimeMS: reply.elapsedTime ? Math.round(reply.elapsedTime) : 0,
            userName: user.name,
            userEmail: user.email,
            userSystemRole: user.systemRole
        };

        await request.server.auditLogQueue.enqueue(auditLog);
    } catch(error) {
        appLogger.error(error, 'Unexpected error occurred in auditTrailMiddleware.');
    }
};