import { constants as httpConstants } from 'http2';
import { AuthRepoProvider } from '../data/factories/AuthRepoProvider.js';
import { MongoDbRepoProvider } from '../data/factories/MongoDbRepoProvider.js';
import { OrgRepoProvider } from '../data/factories/OrgRepoProvider.js';
import { OrgRole } from '../data/models/prisma/generated/prisma-client-auth/index.js';
import {
    TListAuditLogsFilter,
    TListSuperAdminAlertsFilter,
    TOrgMemberWithUser,
    TOrgWithMemberRole,
    TPaginatedResult,
    TPrismaOrganisation,
    TPrismaUser
} from '../data/data.types.js';
import { IAuditLogs } from '../data/models/audit_logs.js';
import { ISuperAdminAlert } from '../data/models/super_admin_alert.js';
import { cacheService } from '../infra/cache/CacheService.js';
import { ErrorCodeEnum, OrgRoleEnum, SeverityEnum, SystemRoleEnum } from '../types/common.js';
import { RBAC_ORG_MEMBER_PREFIX } from '../types/constants.js';
import {
    getReportSummaryCacheKey,
    invalidateOrgMemberCache,
    invalidateOrgRelatedCaches,
    invalidateUserCaches
} from '../utils/cacheUtil.js';
import { AppError } from '../utils/errorUtil.js';
import { normalizePagination } from '../utils/paginationUtil.js';
import { isValidObjectId } from '../utils/slugUtil.js';

export class AdminService {
    async listUsers(): Promise<TPrismaUser[]> {
        const authRepo = AuthRepoProvider.getAuthRepo();
        return authRepo.listUsers();
    }

    async setUserActiveStatus(
        targetUserId: string,
        actorUserId: string,
        isActive: boolean
    ): Promise<TPrismaUser> {
        if(!isActive && targetUserId === actorUserId) {
            throw new AppError(
                'Cannot deactivate your own super admin account',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        const target = await authRepo.getUserById(targetUserId);
        if(!target) {
            throw new AppError('User not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.USER_NOT_FOUND);
        }

        if(!isActive && target.systemRole === SystemRoleEnum.SUPER_ADMIN) {
            throw new AppError(
                'Cannot deactivate a super admin user',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }

        const updated = await authRepo.updateUserActiveStatus(targetUserId, isActive);
        if(!updated) {
            throw new AppError('User not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.USER_NOT_FOUND);
        }

        await Promise.all([
            invalidateUserCaches(targetUserId),
            cacheService.deleteByPrefix(RBAC_ORG_MEMBER_PREFIX)
        ]);

        return updated;
    }

    async listAllOrganisations(page?: number, limit?: number): Promise<{
        items: TOrgWithMemberRole[];
        page: number;
        limit: number;
        total: number;
    }> {
        const { page: safePage, limit: safeLimit, skip } = normalizePagination(page, limit);
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const { items, total } = await orgRepo.listAllOrganisations(skip, safeLimit);

        return { items, page: safePage, limit: safeLimit, total };
    }

    async updateOrganisationQuota(orgId: number, monthlyAlertQuota: number): Promise<TPrismaOrganisation> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const updated = await orgRepo.updateOrganisation(orgId, { monthlyAlertQuota });
        if(!updated) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await Promise.all([
            cacheService.delete(getReportSummaryCacheKey(orgId)),
            cacheService.delete(getReportSummaryCacheKey(null))
        ]);

        return updated;
    }

    async updateOrganisationSuspension(orgId: number, isSuspended: boolean): Promise<TPrismaOrganisation> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const updated = await orgRepo.updateOrganisation(orgId, { isSuspended });
        if(!updated) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await invalidateOrgRelatedCaches(orgId);
        return updated;
    }

    async changeMemberRole(orgId: number, userId: string, role: OrgRoleEnum): Promise<TOrgMemberWithUser> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const existing = await orgRepo.getOrgMember(orgId, userId);
        if(!existing) {
            throw new AppError('Organisation member not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        if(existing.role === OrgRole.OWNER && role !== OrgRoleEnum.OWNER) {
            const ownerCount = await orgRepo.countOrgOwners(orgId);
            if(ownerCount <= 1) {
                throw new AppError(
                    'Organisation must retain at least one OWNER',
                    httpConstants.HTTP_STATUS_BAD_REQUEST,
                    ErrorCodeEnum.BAD_REQUEST
                );
            }
        }

        const updated = await orgRepo.updateOrgMemberRole(orgId, userId, role as OrgRole);
        if(!updated) {
            throw new AppError('Organisation member not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await invalidateOrgMemberCache(userId, orgId);
        return updated;
    }

    async listAuditLogs(input: {
        orgId?: number;
        userId?: string;
        method?: string;
        responseStatusCode?: number;
        page?: number;
        limit?: number;
    }): Promise<TPaginatedResult<IAuditLogs> & { page: number; limit: number }> {
        const { page, limit, skip } = normalizePagination(input.page, input.limit);
        const filter: TListAuditLogsFilter = {
            orgId: input.orgId,
            userId: input.userId,
            method: input.method,
            responseStatusCode: input.responseStatusCode,
            skip,
            limit
        };

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const result = await mongoRepo.listAuditLogs(filter);
        return { ...result, page, limit };
    }

    async listSuperAdminAlerts(input: {
        orgId?: number;
        isRead?: boolean;
        severity?: SeverityEnum;
        page?: number;
        limit?: number;
    }): Promise<TPaginatedResult<ISuperAdminAlert> & { page: number; limit: number }> {
        const { page, limit, skip } = normalizePagination(input.page, input.limit);
        const filter: TListSuperAdminAlertsFilter = {
            orgId: input.orgId,
            isRead: input.isRead,
            severity: input.severity,
            skip,
            limit
        };

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const result = await mongoRepo.listSuperAdminAlerts(filter);
        return { ...result, page, limit };
    }

    async markAlertRead(alertId: string, isRead: boolean): Promise<ISuperAdminAlert> {
        if(!isValidObjectId(alertId)) {
            throw new AppError('Invalid alertId format', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const updated = await mongoRepo.markSuperAdminAlertRead(alertId, isRead);
        if(!updated) {
            throw new AppError('Super admin alert not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        return updated;
    }
}

export const adminService = new AdminService();
