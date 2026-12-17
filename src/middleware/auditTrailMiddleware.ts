import { FastifyReply, FastifyRequest } from 'fastify';
import { appLogger } from '../logger.js';
import { SystemRoleEnum, TAny, TUser } from '../types/common.js';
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
        const isAuthRoute = cleanUrl.startsWith('/api/auth/');
        if(cleanUrl === '/health' || (!request.curUser && !isAuthRoute)) {
            return;
        }

        const user = request.curUser as TUser | null;
        const contentType = request.headers['content-type'] || '';
        const rawBody: TAny = contentType.includes('application/json') && request.body ? request.body : {};
        const updateObject: TAny = sanitizeValue(rawBody);
        const attemptedEmail =
            rawBody && typeof rawBody === 'object' && typeof (rawBody as Record<string, unknown>).email === 'string'
                ? String((rawBody as Record<string, unknown>).email).trim().toLowerCase()
                : '';
        
        const params = (request.params || {}) as Record<string, unknown>;
        const parsedParamOrgId = params.orgId ? Number(params.orgId) : NaN;
        const resolvedOrgId =
            request.orgId ?? (Number.isInteger(parsedParamOrgId) && parsedParamOrgId > 0 ? parsedParamOrgId : null);

        const auditLog: TAuditLogEntry = {
            ipAddress: request.ip,
            userAgent: request.headers[RequestHeadersEnum.USER_AGENT],
            host: request.headers[RequestHeadersEnum.HOST],
            userId: user?.id ?? '-1',
            method: request.method,
            path: request.routeOptions?.url || cleanUrl,
            url: request.url,
            orgId: resolvedOrgId,
            contentType,
            updateObject,
            responseStatusCode: reply?.statusCode,
            requestTimeStamp: new Date(),
            responseTimeMS: reply.elapsedTime ? Math.round(reply.elapsedTime) : 0,
            userName: user?.name ?? 'Anonymous',
            userEmail: user?.email ?? (attemptedEmail || 'anonymous@fake.com'),
            userSystemRole: user?.systemRole ?? SystemRoleEnum.USER
        };

        await request.server.auditLogQueue.enqueue(auditLog);
    } catch(error) {
        appLogger.error(error, 'Unexpected error occurred in auditTrailMiddleware.');
    }
};