import { FastifyReply, FastifyRequest } from 'fastify';
import { appLogger } from '../logger.js';
import { TAny, TUser } from '../types/common.js';
import { TAuditLogEntry } from '../apps/admin/admin.types.js';
import { RequestHeadersEnum } from '../data/data.types.js';

const SENSITIVE_KEYS = new Set([
    'password',
    'newpassword',
    'currentpassword',
    'passwordhash',
    'hashpassword',
    'token',
    'refreshtoken',
    'accesstoken',
    'secret',
    'authorization'
]);

const sanitizeValue = (value: unknown): unknown => {
    if(Array.isArray(value)) {
        return value.map((item) => sanitizeValue(item));
    }

    if(value && typeof value === 'object') {
        const sanitized: Record<string, unknown> = {};
        for(const [key, entryValue] of Object.entries(value as Record<string, unknown>)) {
            sanitized[key] = SENSITIVE_KEYS.has(key.toLowerCase())
                ? '**********'
                : sanitizeValue(entryValue);
        }
        return sanitized;
    }

    return value;
};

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
        const rawBody: TAny = contentType.includes('application/json') && request.body ? request.body : {};
        const updateObject: TAny = sanitizeValue(rawBody);
        
        const params = (request.params || {}) as Record<string, unknown>;
        const parsedParamOrgId = params.orgId ? Number(params.orgId) : NaN;
        const resolvedOrgId =
            request.orgId ?? (Number.isInteger(parsedParamOrgId) && parsedParamOrgId > 0 ? parsedParamOrgId : null);

        const auditLog: TAuditLogEntry = {
            ipAddress: request.ip,
            userAgent: request.headers[RequestHeadersEnum.USER_AGENT],
            host: request.headers[RequestHeadersEnum.HOST],
            userId: user.id,
            method: request.method,
            path: request.routeOptions?.url || cleanUrl,
            url: request.url,
            orgId: resolvedOrgId,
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