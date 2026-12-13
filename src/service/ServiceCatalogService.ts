import { constants as httpConstants } from 'http2';
import { OrgRepoProvider } from '../data/factories/OrgRepoProvider.js';
import { ServiceRepoProvider } from '../data/factories/ServiceRepoProvider.js';
import {
    TPaginatedResult,
    TPrismaOnCallSchedule,
    TPrismaService
} from '../data/data.types.js';
import { ServiceTier } from '../data/models/prisma/generated/prisma-client-auth/index.js';
import { ErrorCodeEnum, ServiceTierEnum } from '../types/common.js';
import { invalidateScheduleCache, invalidateServiceCache } from '../utils/cacheUtil.js';
import { AppError } from '../utils/errorUtil.js';
import { normalizePagination } from '../utils/paginationUtil.js';
import { slugify } from '../utils/slugUtil.js';

export class ServiceCatalogService {
    async createService(
        orgId: number,
        input: { name: string; slug?: string; tier?: ServiceTierEnum; slaResponseMins?: number }
    ): Promise<TPrismaService> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const org = await orgRepo.getOrganisationById(orgId);
        if(!org) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        if(org.isSuspended) {
            throw new AppError('Organisation is suspended', httpConstants.HTTP_STATUS_FORBIDDEN, ErrorCodeEnum.ACCESS_DENIED);
        }

        const computedSlug = slugify(input.slug || input.name);
        if(!computedSlug) {
            throw new AppError('Service slug is invalid', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        const serviceRepo = ServiceRepoProvider.getServiceRepo();
        const existing = await serviceRepo.getServiceByOrgAndSlug(orgId, computedSlug);
        if(existing) {
            throw new AppError(
                'Service slug already exists in this organisation',
                httpConstants.HTTP_STATUS_CONFLICT,
                ErrorCodeEnum.CONFLICT
            );
        }

        return serviceRepo.createService({
            orgId,
            name: input.name.trim(),
            slug: computedSlug,
            tier: input.tier as ServiceTier | undefined,
            slaResponseMins: input.slaResponseMins
        });
    }

    async listServicesByOrg(
        orgId: number,
        page?: number,
        limit?: number
    ): Promise<TPaginatedResult<TPrismaService> & { page: number; limit: number }> {
        const { page: safePage, limit: safeLimit, skip } = normalizePagination(page, limit);
        const serviceRepo = ServiceRepoProvider.getServiceRepo();
        const res = await serviceRepo.listServicesByOrg(orgId, skip, safeLimit);
        return { ...res, page: safePage, limit: safeLimit };
    }

    async getServiceById(serviceId: number): Promise<TPrismaService> {
        const serviceRepo = ServiceRepoProvider.getServiceRepo();
        const service = await serviceRepo.getServiceById(serviceId);
        if(!service) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        return service;
    }

    async updateService(
        serviceId: number,
        input: { name?: string; slug?: string; tier?: ServiceTierEnum; slaResponseMins?: number }
    ): Promise<TPrismaService> {
        const existing = await this.getServiceById(serviceId);
        const serviceRepo = ServiceRepoProvider.getServiceRepo();

        const updateData: { name?: string; slug?: string; tier?: ServiceTier; slaResponseMins?: number } = {};
        if(input.name !== undefined) {
            updateData.name = input.name.trim();
        }
        if(input.slug !== undefined) {
            const computedSlug = slugify(input.slug);
            if(!computedSlug) {
                throw new AppError('Service slug is invalid', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
            }
            if(computedSlug !== existing.slug) {
                const collision = await serviceRepo.getServiceByOrgAndSlug(existing.orgId, computedSlug);
                if(collision && collision.id !== serviceId) {
                    throw new AppError('Service slug already exists in this organisation', httpConstants.HTTP_STATUS_CONFLICT, ErrorCodeEnum.CONFLICT);
                }
            }
            updateData.slug = computedSlug;
        }
        if(input.tier !== undefined) {
            updateData.tier = input.tier as ServiceTier;
        }
        if(input.slaResponseMins !== undefined) {
            updateData.slaResponseMins = input.slaResponseMins;
        }

        const updated = await serviceRepo.updateService(serviceId, updateData);
        if(!updated) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        return updated;
    }

    async deleteService(serviceId: number): Promise<void> {
        const serviceRepo = ServiceRepoProvider.getServiceRepo();
        const deleted = await serviceRepo.deleteService(serviceId);
        if(!deleted) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await invalidateServiceCache(serviceId);
    }

    private async assertValidShiftMember(orgId: number, userId: string): Promise<void> {
        const orgRepo = OrgRepoProvider.getOrgRepo();
        const member = await orgRepo.getOrgMember(orgId, userId);
        if(!member || !member.user.isActive) {
            throw new AppError(
                'Schedule assignee must be an active member of this organisation',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }
    }

    private parseDateRange(startStr: string, endStr: string): { shiftStart: Date; shiftEnd: Date } {
        const shiftStart = new Date(startStr);
        const shiftEnd = new Date(endStr);
        if(Number.isNaN(shiftStart.getTime()) || Number.isNaN(shiftEnd.getTime())) {
            throw new AppError('Invalid shiftStart or shiftEnd date', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }
        if(shiftEnd <= shiftStart) {
            throw new AppError('shiftEnd must be later than shiftStart', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }
        return { shiftStart, shiftEnd };
    }

    async createSchedule(
        serviceId: number,
        input: { userId: string; priorityLevel?: number; shiftStart: string; shiftEnd: string }
    ): Promise<TPrismaOnCallSchedule> {
        const service = await this.getServiceById(serviceId);
        const { shiftStart, shiftEnd } = this.parseDateRange(input.shiftStart, input.shiftEnd);
        await this.assertValidShiftMember(service.orgId, input.userId);

        const serviceRepo = ServiceRepoProvider.getServiceRepo();
        return serviceRepo.createSchedule({
            serviceId,
            userId: input.userId,
            priorityLevel: input.priorityLevel,
            shiftStart,
            shiftEnd
        });
    }

    async listSchedules(
        serviceId: number,
        page?: number,
        limit?: number
    ): Promise<TPaginatedResult<TPrismaOnCallSchedule> & { page: number; limit: number }> {
        await this.getServiceById(serviceId);
        const { page: safePage, limit: safeLimit, skip } = normalizePagination(page, limit);
        const serviceRepo = ServiceRepoProvider.getServiceRepo();
        const res = await serviceRepo.listSchedulesByService(serviceId, skip, safeLimit);
        return { ...res, page: safePage, limit: safeLimit };
    }

    async getCurrentOnCall(serviceId: number): Promise<TPrismaOnCallSchedule[]> {
        await this.getServiceById(serviceId);
        const serviceRepo = ServiceRepoProvider.getServiceRepo();
        return serviceRepo.getActiveOnCallSchedules(serviceId, new Date());
    }

    async updateSchedule(
        serviceId: number,
        scheduleId: number,
        input: { userId?: string; priorityLevel?: number; shiftStart?: string; shiftEnd?: string }
    ): Promise<TPrismaOnCallSchedule> {
        const service = await this.getServiceById(serviceId);
        const serviceRepo = ServiceRepoProvider.getServiceRepo();
        const existing = await serviceRepo.getScheduleById(scheduleId);
        if(!existing || existing.serviceId !== serviceId) {
            throw new AppError('On-call schedule not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        if(input.userId !== undefined) {
            await this.assertValidShiftMember(service.orgId, input.userId);
        }

        const nextStart = input.shiftStart ?? existing.shiftStart.toISOString();
        const nextEnd = input.shiftEnd ?? existing.shiftEnd.toISOString();
        const { shiftStart, shiftEnd } = this.parseDateRange(nextStart, nextEnd);

        const updated = await serviceRepo.updateSchedule(scheduleId, {
            ...(input.userId !== undefined ? { userId: input.userId } : {}),
            ...(input.priorityLevel !== undefined ? { priorityLevel: input.priorityLevel } : {}),
            ...(input.shiftStart !== undefined ? { shiftStart } : {}),
            ...(input.shiftEnd !== undefined ? { shiftEnd } : {})
        });

        if(!updated) {
            throw new AppError('On-call schedule not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        return updated;
    }

    async deleteSchedule(serviceId: number, scheduleId: number): Promise<void> {
        const serviceRepo = ServiceRepoProvider.getServiceRepo();
        const existing = await serviceRepo.getScheduleById(scheduleId);
        if(!existing || existing.serviceId !== serviceId) {
            throw new AppError('On-call schedule not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await serviceRepo.deleteSchedule(scheduleId);
        await invalidateScheduleCache(scheduleId);
    }
}

export const serviceCatalogService = new ServiceCatalogService();
