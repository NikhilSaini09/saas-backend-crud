import { constants as httpConstants } from 'http2';
import { AuthRepoProvider } from '../data/factories/AuthRepoProvider.js';
import { MongoDbRepoProvider } from '../data/factories/MongoDbRepoProvider.js';
import { OrgRepoProvider } from '../data/factories/OrgRepoProvider.js';
import {
    TOrgMemberWithUser,
    TOrgWithMemberRole,
    TPaginatedResult,
    TPrismaOrganisation
} from '../data/data.types.js';
import { IAuditLogs } from '../data/models/audit_logs.js';
import { OrgRole } from '../data/models/prisma/generated/prisma-client-auth/index.js';
import { ErrorCodeEnum, OrgRoleEnum, SystemRoleEnum, TUser } from '../types/common.js';
import { invalidateOrgMemberCache, invalidateOrgRelatedCaches } from '../utils/cacheUtil.js';
import { AppError } from '../utils/errorUtil.js';
import { normalizePagination } from '../utils/paginationUtil.js';
import { slugify } from '../utils/slugUtil.js';

export class OrgService {
    async createOrganisation(
        ownerUserId: string,
        input: { name: string; slug?: string; monthlyAlertQuota?: number }
    ): Promise<TPrismaOrganisation> {
        const computedSlug = slugify(input.slug || input.name);
        if(!computedSlug) {
            throw new AppError('Organisation slug is invalid', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        const orgRepo = OrgRepoProvider.getOrgRepo();
        const existingSlug = await orgRepo.getOrganisationBySlug(computedSlug);
        if(existingSlug) {
            throw new AppError('Organisation slug already exists', httpConstants.HTTP_STATUS_CONFLICT, ErrorCodeEnum.CONFLICT);
        }

        const org = await orgRepo.createOrganisationWithOwner({
            name: input.name.trim(),
            slug: computedSlug,
            monthlyAlertQuota: input.monthlyAlertQuota,
            ownerUserId
        });

        await invalidateOrgMemberCache(ownerUserId, org.id);
        return org;
    }

    async listOrganisations(
        user: TUser,
        page?: number,
        limit?: number
    ): Promise<TPaginatedResult<TOrgWithMemberRole> & { page: number; limit: number }> {
        const { page: safePage, limit: safeLimit, skip } = normalizePagination(page, limit);
        const orgRepo = OrgRepoProvider.getOrgRepo();

        if(user.systemRole === SystemRoleEnum.SUPER_ADMIN) {
            const authRepo = AuthRepoProvider.getAuthRepo();
            const isSuperAdmin = await authRepo.isUserSuperAdmin(user.id);
            if(isSuperAdmin) {
                const res = await orgRepo.listAllOrganisations(skip, safeLimit);
                return { ...res, page: safePage, limit: safeLimit };
            }
        }

        const res = await orgRepo.listOrganisationsForUser(user.id, skip, safeLimit);
        return { ...res, page: safePage, limit: safeLimit };
    }

    async getOrganisationById(orgId: number): Promise<TPrismaOrganisation> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const org = await orgRepo.getOrganisationById(orgId);
        if(!org) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        return org;
    }

    async updateOrganisation(
        orgId: number,
        input: { name?: string; slug?: string }
    ): Promise<TPrismaOrganisation> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const existing = await orgRepo.getOrganisationById(orgId);
        if(!existing) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const updateData: { name?: string; slug?: string } = {};
        if(input.name !== undefined) {
            updateData.name = input.name.trim();
        }
        if(input.slug !== undefined) {
            const computedSlug = slugify(input.slug);
            if(!computedSlug) {
                throw new AppError('Organisation slug is invalid', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
            }
            if(computedSlug !== existing.slug) {
                const collision = await orgRepo.getOrganisationBySlug(computedSlug);
                if(collision && collision.id !== orgId) {
                    throw new AppError('Organisation slug already exists', httpConstants.HTTP_STATUS_CONFLICT, ErrorCodeEnum.CONFLICT);
                }
            }
            updateData.slug = computedSlug;
        }

        const updated = await orgRepo.updateOrganisation(orgId, updateData);
        if(!updated) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        return updated;
    }

    async deleteOrganisation(orgId: number): Promise<void> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const deleted = await orgRepo.deleteOrganisation(orgId);
        if(!deleted) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await invalidateOrgRelatedCaches(orgId);
    }

    async listMembers(
        orgId: number,
        page?: number,
        limit?: number
    ): Promise<TPaginatedResult<TOrgMemberWithUser> & { page: number; limit: number }> {
        await this.getOrganisationById(orgId);
        const { page: safePage, limit: safeLimit, skip } = normalizePagination(page, limit);
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const res = await orgRepo.listOrgMembers(orgId, skip, safeLimit);
        return { ...res, page: safePage, limit: safeLimit };
    }

    async addMember(
        orgId: number,
        input: { userId?: string; email?: string; role: OrgRoleEnum }
    ): Promise<TOrgMemberWithUser> {
        await this.getOrganisationById(orgId);
        const authRepo = AuthRepoProvider.getAuthRepo();

        const targetUser = input.userId
            ? await authRepo.getUserById(input.userId)
            : input.email
                ? await authRepo.getUserByEmail(input.email)
                : null;

        if(!targetUser || !targetUser.id) {
            throw new AppError('Target user not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.USER_NOT_FOUND);
        }

        if(!targetUser.isActive) {
            throw new AppError('Cannot add an inactive user to an organisation', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
        }

        const orgRepo = OrgRepoProvider.getOrgRepo();
        const existingMember = await orgRepo.getOrgMember(orgId, targetUser.id);
        if(existingMember) {
            throw new AppError('User is already a member of this organisation', httpConstants.HTTP_STATUS_CONFLICT, ErrorCodeEnum.CONFLICT);
        }

        const member = await orgRepo.addOrgMember(orgId, targetUser.id, input.role as OrgRole);
        await invalidateOrgMemberCache(targetUser.id, orgId);
        return member;
    }

    async updateMemberRole(
        orgId: number,
        targetUserId: string,
        role: OrgRoleEnum
    ): Promise<TOrgMemberWithUser> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const existing = await orgRepo.getOrgMember(orgId, targetUserId);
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

        const updated = await orgRepo.updateOrgMemberRole(orgId, targetUserId, role as OrgRole);
        if(!updated) {
            throw new AppError('Organisation member not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await invalidateOrgMemberCache(targetUserId, orgId);
        return updated;
    }

    async removeMember(orgId: number, targetUserId: string): Promise<void> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const existing = await orgRepo.getOrgMember(orgId, targetUserId);
        if(!existing) {
            throw new AppError('Organisation member not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        if(existing.role === OrgRole.OWNER) {
            const ownerCount = await orgRepo.countOrgOwners(orgId);
            if(ownerCount <= 1) {
                throw new AppError(
                    'Cannot remove the last OWNER of an organisation',
                    httpConstants.HTTP_STATUS_BAD_REQUEST,
                    ErrorCodeEnum.BAD_REQUEST
                );
            }
        }

        await orgRepo.removeOrgMember(orgId, targetUserId);
        await invalidateOrgMemberCache(targetUserId, orgId);
    }

    async listOrgAuditLogs(
        orgId: number,
        query: { userId?: string; method?: string; responseStatusCode?: number; page?: number; limit?: number }
    ): Promise<TPaginatedResult<IAuditLogs> & { page: number; limit: number }> {
        await this.getOrganisationById(orgId);
        const { page, limit, skip } = normalizePagination(query.page, query.limit);
        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const result = await mongoRepo.listAuditLogs({
            orgId,
            userId: query.userId,
            method: query.method,
            responseStatusCode: query.responseStatusCode,
            skip,
            limit
        });
        return { ...result, page, limit };
    }
}

export const orgService = new OrgService();
