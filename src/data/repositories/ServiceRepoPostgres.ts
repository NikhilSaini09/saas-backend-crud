import {
    TCreateScheduleInput,
    TCreateServiceInput,
    TPaginatedResult,
    TPrismaOnCallSchedule,
    TPrismaService,
    TUpdateScheduleInput,
    TUpdateServiceInput
} from '../data.types.js';
import { PrismaClient } from '../models/prisma/generated/prisma-client-auth/index.js';
import { IServiceRepo } from './interfaces/IServiceRepo.js';

const SCHEDULE_WITH_USER_SELECT = {
    id: true,
    serviceId: true,
    userId: true,
    priorityLevel: true,
    shiftStart: true,
    shiftEnd: true,
    user: {
        select: {
            id: true,
            name: true,
            email: true,
            isActive: true
        }
    }
} as const;

export class ServiceRepoPostgres implements IServiceRepo {
    private prismaClient: PrismaClient;

    constructor(prismaClient: PrismaClient) {
        this.prismaClient = prismaClient;
    }

    async createService(data: TCreateServiceInput): Promise<TPrismaService> {
        return this.prismaClient.service.create({
            data: {
                orgId: data.orgId,
                name: data.name,
                slug: data.slug,
                ...(data.tier ? { tier: data.tier } : {}),
                ...(typeof data.slaResponseMins === 'number'
                    ? { slaResponseMins: data.slaResponseMins }
                    : {})
            }
        });
    }

    async listServicesByOrg(orgId: number, skip: number, limit: number): Promise<TPaginatedResult<TPrismaService>> {
        const where = { orgId };
        const [items, total] = await Promise.all([
            this.prismaClient.service.findMany({
                where,
                orderBy: { id: 'asc' },
                skip,
                take: limit
            }),
            this.prismaClient.service.count({ where })
        ]);

        return { items, total };
    }

    async getServiceById(serviceId: number): Promise<TPrismaService | null> {
        return this.prismaClient.service.findUnique({
            where: { id: serviceId }
        });
    }

    async getServiceByOrgAndSlug(orgId: number, slug: string): Promise<TPrismaService | null> {
        return this.prismaClient.service.findUnique({
            where: {
                // eslint-disable-next-line camelcase
                orgId_slug: { orgId, slug }
            }
        });
    }

    async updateService(serviceId: number, data: TUpdateServiceInput): Promise<TPrismaService | null> {
        const existing = await this.getServiceById(serviceId);
        if(!existing) {
            return null;
        }

        return this.prismaClient.service.update({
            where: { id: serviceId },
            data
        });
    }

    async deleteService(serviceId: number): Promise<boolean> {
        const existing = await this.getServiceById(serviceId);
        if(!existing) {
            return false;
        }

        await this.prismaClient.service.delete({
            where: { id: serviceId }
        });
        return true;
    }

    async createSchedule(data: TCreateScheduleInput): Promise<TPrismaOnCallSchedule> {
        return this.prismaClient.onCallSchedule.create({
            data: {
                serviceId: data.serviceId,
                userId: data.userId,
                ...(typeof data.priorityLevel === 'number'
                    ? { priorityLevel: data.priorityLevel }
                    : {}),
                shiftStart: data.shiftStart,
                shiftEnd: data.shiftEnd
            },
            select: SCHEDULE_WITH_USER_SELECT
        });
    }

    async listSchedulesByService(
        serviceId: number,
        skip: number,
        limit: number
    ): Promise<TPaginatedResult<TPrismaOnCallSchedule>> {
        const where = { serviceId };
        const [items, total] = await Promise.all([
            this.prismaClient.onCallSchedule.findMany({
                where,
                orderBy: [{ priorityLevel: 'asc' }, { shiftStart: 'asc' }],
                skip,
                take: limit,
                select: SCHEDULE_WITH_USER_SELECT
            }),
            this.prismaClient.onCallSchedule.count({ where })
        ]);

        return { items, total };
    }

    async getScheduleById(scheduleId: number): Promise<TPrismaOnCallSchedule | null> {
        return this.prismaClient.onCallSchedule.findUnique({
            where: { id: scheduleId },
            select: SCHEDULE_WITH_USER_SELECT
        });
    }

    async updateSchedule(scheduleId: number, data: TUpdateScheduleInput): Promise<TPrismaOnCallSchedule | null> {
        const existing = await this.prismaClient.onCallSchedule.findUnique({
            where: { id: scheduleId },
            select: { id: true }
        });
        if(!existing) {
            return null;
        }

        return this.prismaClient.onCallSchedule.update({
            where: { id: scheduleId },
            data,
            select: SCHEDULE_WITH_USER_SELECT
        });
    }

    async deleteSchedule(scheduleId: number): Promise<boolean> {
        const existing = await this.prismaClient.onCallSchedule.findUnique({
            where: { id: scheduleId },
            select: { id: true }
        });
        if(!existing) {
            return false;
        }

        await this.prismaClient.onCallSchedule.delete({
            where: { id: scheduleId }
        });
        return true;
    }

    async getActiveOnCallSchedules(serviceId: number, at: Date): Promise<TPrismaOnCallSchedule[]> {
        return this.prismaClient.onCallSchedule.findMany({
            where: {
                serviceId,
                shiftStart: { lte: at },
                shiftEnd: { gte: at },
                user: { isActive: true }
            },
            orderBy: [{ priorityLevel: 'asc' }, { shiftStart: 'asc' }],
            select: SCHEDULE_WITH_USER_SELECT
        });
    }
}
