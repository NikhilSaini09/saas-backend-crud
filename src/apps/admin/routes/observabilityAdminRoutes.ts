import { HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../../middleware/authenticateUserMiddleware.js';
import { checkSuperAdminMiddleware } from '../../../middleware/checkSuperAdmin.js';
import {
    AlertActionResponseSchema,
    AlertIdParamSchema,
    AlertsQuerySchema,
    AuditLogsQuerySchema,
    ListAlertsResponseSchema,
    ListAuditLogsResponseSchema,
    MarkAlertReadBodySchema
} from '../admin.types.js';
import { listAlertsHandler } from '../handlers/ListAlertsHandler.js';
import { listAuditLogsHandler } from '../handlers/ListAuditLogsHandler.js';
import { markAlertReadHandler } from '../handlers/MarkAlertReadHandler.js';

export const observabilityAdminRoutes: RouteOptions[] = [
    {
        method: 'GET' as HTTPMethods,
        url: '/audit-logs',
        schema: {
            querystring: AuditLogsQuerySchema,
            response: {
                200: ListAuditLogsResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: listAuditLogsHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/alerts',
        schema: {
            querystring: AlertsQuerySchema,
            response: {
                200: ListAlertsResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: listAlertsHandler
    },
    {
        method: 'PATCH' as HTTPMethods,
        url: '/alerts/:alertId/read',
        schema: {
            params: AlertIdParamSchema,
            body: MarkAlertReadBodySchema,
            response: {
                200: AlertActionResponseSchema
            }
        },
        preHandler: [authenticateUserMiddleware, checkSuperAdminMiddleware],
        handler: markAlertReadHandler
    }
];
