import { cacheService } from '../infra/cache/CacheService.js';
import {
    AUTH_REVOKED_SID_PREFIX,
    AUTH_SUPER_ADMIN_CACHE_PREFIX,
    AUTH_USER_CACHE_PREFIX,
    RBAC_INCIDENT_ORG_PREFIX,
    RBAC_ORG_MEMBER_PREFIX,
    RBAC_RUNBOOK_ORG_PREFIX,
    RBAC_SCHEDULE_ORG_PREFIX,
    RBAC_SERVICE_ORG_PREFIX,
    REPORTS_SUMMARY_CACHE_PREFIX,
    USERS_LIST_CACHE_KEY
} from '../types/constants.js';

export const getAuthUserCacheKey = (userId: string): string => `${AUTH_USER_CACHE_PREFIX}${userId}`;

export const getSuperAdminCacheKey = (userId: string): string => `${AUTH_SUPER_ADMIN_CACHE_PREFIX}${userId}`;

export const getRevokedSessionCacheKey = (sessionId: string): string => `${AUTH_REVOKED_SID_PREFIX}${sessionId}`;

export const getOrgMemberCacheKey = (userId: string, orgId: number): string =>
    `${RBAC_ORG_MEMBER_PREFIX}${orgId}:member:${userId}`;

export const getServiceOrgCacheKey = (serviceId: number): string => `${RBAC_SERVICE_ORG_PREFIX}${serviceId}`;

export const getIncidentOrgCacheKey = (incidentId: number): string => `${RBAC_INCIDENT_ORG_PREFIX}${incidentId}`;

export const getScheduleOrgCacheKey = (scheduleId: number): string => `${RBAC_SCHEDULE_ORG_PREFIX}${scheduleId}`;

export const getRunbookOrgCacheKey = (runbookId: string): string => `${RBAC_RUNBOOK_ORG_PREFIX}${runbookId}`;

export const getReportSummaryCacheKey = (orgId?: number | null): string =>
    `${REPORTS_SUMMARY_CACHE_PREFIX}${typeof orgId === 'number' ? orgId : 'all'}`;

export const invalidateReportSummaryCaches = async (orgId?: number | null): Promise<void> => {
    const keys = [getReportSummaryCacheKey(null)];
    if(typeof orgId === 'number') {
        keys.push(getReportSummaryCacheKey(orgId));
    }

    await Promise.all(keys.map((key) => cacheService.delete(key)));
};

export const invalidateUserCaches = async (userId: string): Promise<void> => {
    await Promise.all([
        cacheService.delete(getAuthUserCacheKey(userId)),
        cacheService.delete(getSuperAdminCacheKey(userId)),
        cacheService.delete(USERS_LIST_CACHE_KEY)
    ]);
};

export const invalidateOrgMemberCache = async (userId: string, orgId: number): Promise<void> => {
    await cacheService.delete(getOrgMemberCacheKey(userId, orgId));
};

export const invalidateOrgRelatedCaches = async (orgId: number): Promise<void> => {
    await Promise.all([
        cacheService.deleteByPrefix(`${RBAC_ORG_MEMBER_PREFIX}${orgId}:`),
        invalidateReportSummaryCaches(orgId)
    ]);
};

export const invalidateServiceCache = async (serviceId: number): Promise<void> => {
    await cacheService.delete(getServiceOrgCacheKey(serviceId));
};

export const invalidateIncidentCache = async (incidentId: number): Promise<void> => {
    await cacheService.delete(getIncidentOrgCacheKey(incidentId));
};

export const invalidateScheduleCache = async (scheduleId: number): Promise<void> => {
    await cacheService.delete(getScheduleOrgCacheKey(scheduleId));
};

export const invalidateRunbookCache = async (runbookId: string): Promise<void> => {
    await cacheService.delete(getRunbookOrgCacheKey(runbookId));
};