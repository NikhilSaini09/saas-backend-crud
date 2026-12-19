import { FastifyRequest } from 'fastify';
import { IAuthRepo } from '../data/repositories/interfaces/IAuthRepo.js';
import { AccessLevelEnum, OrgRoleEnum, ResourceEnum, SystemRoleEnum, TUser } from '../types/common.js';
import { isValidObjectId } from '../utils/common.js';
import { MongoDbRepoProvider } from '../data/factories/MongoDbRepoProvider.js';

export const RBAC_PERMISSION_MATRIX: Record<
    OrgRoleEnum,
    Partial<Record<ResourceEnum, readonly AccessLevelEnum[]>>
> = {
    [OrgRoleEnum.OWNER]: {
        [ResourceEnum.ORGANISATIONS]: [AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.MEMBERS]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.SERVICES]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.SCHEDULES]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.INCIDENTS]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.TIMELINES]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.RUNBOOKS]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.AUDIT_LOGS]: [AccessLevelEnum.READ],
        [ResourceEnum.REPORTS]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ]
    },
    [OrgRoleEnum.ADMIN]: {
        [ResourceEnum.ORGANISATIONS]: [AccessLevelEnum.READ, AccessLevelEnum.UPDATE],
        [ResourceEnum.MEMBERS]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.SERVICES]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.SCHEDULES]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.INCIDENTS]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.TIMELINES]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE],
        [ResourceEnum.RUNBOOKS]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE, AccessLevelEnum.DELETE],
        [ResourceEnum.AUDIT_LOGS]: [AccessLevelEnum.READ],
        [ResourceEnum.REPORTS]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ]
    },
    [OrgRoleEnum.RESPONDER]: {
        [ResourceEnum.ORGANISATIONS]: [AccessLevelEnum.READ],
        [ResourceEnum.MEMBERS]: [AccessLevelEnum.READ],
        [ResourceEnum.SERVICES]: [AccessLevelEnum.READ],
        [ResourceEnum.SCHEDULES]: [AccessLevelEnum.READ],
        [ResourceEnum.INCIDENTS]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE],
        [ResourceEnum.TIMELINES]: [AccessLevelEnum.CREATE, AccessLevelEnum.READ, AccessLevelEnum.UPDATE],
        [ResourceEnum.RUNBOOKS]: [AccessLevelEnum.READ, AccessLevelEnum.UPDATE],
        [ResourceEnum.REPORTS]: [AccessLevelEnum.READ]
    },
    [OrgRoleEnum.VIEWER]: {
        [ResourceEnum.ORGANISATIONS]: [AccessLevelEnum.READ],
        [ResourceEnum.MEMBERS]: [AccessLevelEnum.READ],
        [ResourceEnum.SERVICES]: [AccessLevelEnum.READ],
        [ResourceEnum.SCHEDULES]: [AccessLevelEnum.READ],
        [ResourceEnum.INCIDENTS]: [AccessLevelEnum.READ],
        [ResourceEnum.TIMELINES]: [AccessLevelEnum.READ],
        [ResourceEnum.RUNBOOKS]: [AccessLevelEnum.READ],
        [ResourceEnum.REPORTS]: [AccessLevelEnum.READ]
    }
};

export const VALID_RESOURCES = new Set<string>(Object.values(ResourceEnum));

export type TRbacAccessResult = {
    isAllowed: boolean;
    orgRole: OrgRoleEnum | null;
};

export const isOrgRoleAllowed = (
    role: OrgRoleEnum,
    resource: ResourceEnum,
    requiredAccess: AccessLevelEnum
): boolean => {
    const allowedActions = RBAC_PERMISSION_MATRIX[role]?.[resource];
    return Boolean(allowedActions && allowedActions.includes(requiredAccess));
};

export const isOrgCreateAction = (
    resource: ResourceEnum,
    requiredAccess: AccessLevelEnum
): boolean => {
    return resource === ResourceEnum.ORGANISATIONS && requiredAccess === AccessLevelEnum.CREATE;
};

export const isOwnerOrSuperAdminActor = (request: FastifyRequest): boolean => {
    if(request.curUser?.systemRole === SystemRoleEnum.SUPER_ADMIN && request.orgRole === null) {
        return true;
    }
    return request.orgRole === OrgRoleEnum.OWNER;
};

export const isAnyOrgRoleAllowed = (
    resource: ResourceEnum,
    requiredAccess: AccessLevelEnum
): boolean => {
    return Object.values(OrgRoleEnum).some((role) => isOrgRoleAllowed(role, resource, requiredAccess));
};

export const extractResourceFromPath = (routePath?: string): ResourceEnum | undefined => {
    if(!routePath) {
        return undefined;
    }

    const segments = routePath.split('/').filter(Boolean);
    for(let index = segments.length - 1; index >= 0; index--) {
        const segment = segments[index];
        if(!segment.startsWith(':') && VALID_RESOURCES.has(segment)) {
            return segment as ResourceEnum;
        }
    }

    return undefined;
};

export const parsePositiveInt = (value: unknown): number | null => {
    if(value === undefined || value === null || value === '') {
        return null;
    }
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const toRecord = (value: unknown): Record<string, unknown> => {
    return value && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, unknown>
        : {};
};

export const resolveOrgIdFromRequest = async (
    request: FastifyRequest,
    authRepo: IAuthRepo
): Promise<number | null> => {
    const params = toRecord(request.params);
    const query = toRecord(request.query);
    const body = toRecord(request.body);

    const directOrgId =
        parsePositiveInt(params.orgId) ??
        parsePositiveInt(query.orgId) ??
        parsePositiveInt(body.orgId);

    if(directOrgId !== null) {
        return directOrgId;
    }

    const serviceId = parsePositiveInt(params.serviceId) ?? parsePositiveInt(body.serviceId);
    if(serviceId !== null) {
        return authRepo.getOrgIdByServiceId(serviceId);
    }

    const incidentId = parsePositiveInt(params.incidentId) ?? parsePositiveInt(body.incidentId);
    if(incidentId !== null) {
        return authRepo.getOrgIdByIncidentId(incidentId);
    }

    const scheduleId = parsePositiveInt(params.scheduleId);
    if(scheduleId !== null) {
        return authRepo.getOrgIdByScheduleId(scheduleId);
    }

    const runbookId = typeof params.runbookId === 'string' ? params.runbookId : '';
    if(runbookId && isValidObjectId(runbookId)) {
        return MongoDbRepoProvider.getMongoDbRepo().getOrgIdByRunbookId(runbookId);
    }

    return null;
};

export const evaluateOrgResourceAccess = async (
    user: TUser,
    resource: ResourceEnum,
    requiredAccess: AccessLevelEnum,
    orgId: number | null,
    authRepo: IAuthRepo
): Promise<TRbacAccessResult> => {
    if(isOrgCreateAction(resource, requiredAccess)) {
        return { isAllowed: user.isActive, orgRole: null };
    }

    if(!isAnyOrgRoleAllowed(resource, requiredAccess)) {
        return { isAllowed: false, orgRole: null };
    }

    if(typeof orgId !== 'number' || !Number.isInteger(orgId) || orgId <= 0) {
        return { isAllowed: false, orgRole: null };
    }

    const membership = await authRepo.getUserOrgMembership(user.id, orgId);
    if(!membership.isMember || !membership.isUserActive || membership.isSuspended) {
        return { isAllowed: false, orgRole: null };
    }

    const orgRole = membership.role as OrgRoleEnum;
    const isAllowed = isOrgRoleAllowed(orgRole, resource, requiredAccess);
    return {
        isAllowed,
        orgRole: isAllowed ? orgRole : null
    };
};