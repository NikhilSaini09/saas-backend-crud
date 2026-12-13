import {
    TCreateScheduleInput,
    TCreateServiceInput,
    TPaginatedResult,
    TPrismaOnCallSchedule,
    TPrismaService,
    TUpdateScheduleInput,
    TUpdateServiceInput
} from '../../data.types.js';

export interface IServiceRepo {
    createService(data: TCreateServiceInput): Promise<TPrismaService>;
    listServicesByOrg(orgId: number, skip: number, limit: number): Promise<TPaginatedResult<TPrismaService>>;
    getServiceById(serviceId: number): Promise<TPrismaService | null>;
    getServiceByOrgAndSlug(orgId: number, slug: string): Promise<TPrismaService | null>;
    updateService(serviceId: number, data: TUpdateServiceInput): Promise<TPrismaService | null>;
    deleteService(serviceId: number): Promise<boolean>;
    createSchedule(data: TCreateScheduleInput): Promise<TPrismaOnCallSchedule>;
    listSchedulesByService(
        serviceId: number,
        skip: number,
        limit: number
    ): Promise<TPaginatedResult<TPrismaOnCallSchedule>>;
    getScheduleById(scheduleId: number): Promise<TPrismaOnCallSchedule | null>;
    updateSchedule(scheduleId: number, data: TUpdateScheduleInput): Promise<TPrismaOnCallSchedule | null>;
    deleteSchedule(scheduleId: number): Promise<boolean>;
    getActiveOnCallSchedules(serviceId: number, at: Date): Promise<TPrismaOnCallSchedule[]>;
}
