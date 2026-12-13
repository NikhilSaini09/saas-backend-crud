import { TPrismaOnCallSchedule, TPrismaService } from '../../../data/data.types.js';
import { ServiceTierEnum } from '../../../types/common.js';
import { toIsoString } from '../../../utils/slugUtil.js';
import { TScheduleItem, TServiceItem } from '../service.types.js';

export const serializeService = (service: TPrismaService): TServiceItem => ({
    id: service.id,
    orgId: service.orgId,
    name: service.name,
    slug: service.slug,
    tier: service.tier as ServiceTierEnum,
    slaResponseMins: service.slaResponseMins,
    createdAt: toIsoString(service.createdAt),
    updatedAt: toIsoString(service.updatedAt)
});

export const serializeSchedule = (schedule: TPrismaOnCallSchedule): TScheduleItem => ({
    id: schedule.id,
    serviceId: schedule.serviceId,
    userId: schedule.userId,
    priorityLevel: schedule.priorityLevel,
    shiftStart: toIsoString(schedule.shiftStart),
    shiftEnd: toIsoString(schedule.shiftEnd),
    ...(schedule.user ? { user: schedule.user } : {})
});
