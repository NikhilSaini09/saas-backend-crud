import { FastifyReply, FastifyRequest } from 'fastify';
import { appLogger } from '../logger.js';
import { SeverityEnum, SuperAdminAlertTypeEnum, SystemRoleEnum } from '../types/common.js';
import { TSuperAdminAlert } from '../apps/admin/admin.types.js';

type TRouteParams = Record<string, string | undefined>;

export const adminActivityAlertMiddleware = async (
    request: FastifyRequest,
    reply: FastifyReply
): Promise<void> => {
    try {
        if(reply.statusCode < 200 || reply.statusCode >= 300 || !request.curUser) {
            return;
        }

        const actorUserEmail = request.curUser.email;
        const actorSystemRole = request.curUser.systemRole as SystemRoleEnum;
        const ip = request.ip;
        const params = (request.params || {}) as TRouteParams;
        const parsedOrgId = params.orgId ? Number(params.orgId) : NaN;
        const orgId: number | null = Number.isFinite(parsedOrgId) ? parsedOrgId : null;

        let eventType: SuperAdminAlertTypeEnum;
        let severity: SeverityEnum | null = SeverityEnum.SEV4;
        let targetResource = {
            type: '',
            id: ''
        };
        let summary = '';
        const diff = {
            before: null as unknown,
            after: request.body ?? null
        };

        const routePath = request.routeOptions?.url || request.url.split('?')[0];
        const method = request.method;
        const routeKey = `${method}:${routePath}`;

        switch(routeKey) {
            case 'PATCH:/api/admin/v1/orgs/:orgId/quota':
                eventType = SuperAdminAlertTypeEnum.ORG_QUOTA_CHANGED;
                severity = SeverityEnum.SEV3;
                targetResource = { type: 'ORGANIZATION', id: String(params.orgId ?? '') };
                summary = `Organisation ${params.orgId ?? 'unknown'} quota updated by ${actorUserEmail}`;
                break;
            case 'PATCH:/api/admin/v1/orgs/:orgId/suspend':
                eventType = SuperAdminAlertTypeEnum.ORG_SUSPENDED;
                severity = SeverityEnum.SEV1;
                targetResource = { type: 'ORGANIZATION', id: String(params.orgId ?? '') };
                summary = `Organisation ${params.orgId ?? 'unknown'} suspension updated by ${actorUserEmail}`;
                break;
            case 'PATCH:/api/admin/v1/users/:userId/deactivate':
                eventType = SuperAdminAlertTypeEnum.USER_DEACTIVATED;
                severity = SeverityEnum.SEV2;
                targetResource = { type: 'USER', id: String(params.userId ?? '') };
                summary = `User ${params.userId ?? 'unknown'} deactivated by ${actorUserEmail}`;
                break;
            case 'PATCH:/api/admin/v1/orgs/:orgId/members/:userId/role':
                eventType = SuperAdminAlertTypeEnum.ROLE_ESCALATED;
                severity = SeverityEnum.SEV2;
                targetResource = { type: 'ORG_MEMBER', id: String(params.userId ?? '') };
                summary = `Member role changed in org ${params.orgId ?? 'unknown'} by ${actorUserEmail}`;
                break;
            case 'DELETE:/api/services/v1/:serviceId':
                eventType = SuperAdminAlertTypeEnum.SERVICE_DELETED;
                severity = SeverityEnum.SEV2;
                targetResource = { type: 'SERVICE', id: String(params.serviceId ?? '') };
                summary = `Service ${params.serviceId ?? 'unknown'} deleted by ${actorUserEmail}`;
                break;
            case 'POST:/api/incidents/v1/:incidentId/force-close':
                eventType = SuperAdminAlertTypeEnum.INCIDENT_FORCE_CLOSED;
                severity = SeverityEnum.SEV2;
                targetResource = { type: 'INCIDENT', id: String(params.incidentId ?? '') };
                summary = `Incident ${params.incidentId ?? 'unknown'} force-closed by ${actorUserEmail}`;
                break;
            default:
                return;
        }

        if(!summary || summary.trim() === '') {
            return;
        }

        const alertPayload: TSuperAdminAlert = {
            eventType,
            severity,
            actorUserEmail,
            actorSystemRole,
            orgId,
            targetResource,
            summary,
            diff,
            ip
        };

        await request.server.superAdminAlertQueue.enqueue(alertPayload);
    } catch(error) {
        appLogger.error(error, 'Unexpected error in adminActivityAlertMiddleware');
    }
};