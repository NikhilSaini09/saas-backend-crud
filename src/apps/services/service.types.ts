import { Static, Type } from 'typebox';
import {
    PaginationMetaSchema,
    PaginationQuerySchema,
    ServiceTierEnum,
    StatusEnum
} from '../../types/common.js';

export const ServiceItemSchema = Type.Object({
    id: Type.Integer({ minimum: 1 }),
    orgId: Type.Integer({ minimum: 1 }),
    name: Type.String(),
    slug: Type.String(),
    tier: Type.Enum(ServiceTierEnum),
    slaResponseMins: Type.Integer({ minimum: 1 }),
    createdAt: Type.String(),
    updatedAt: Type.String()
});
export type TServiceItem = Static<typeof ServiceItemSchema>;

export const ListServicesQuerySchema = Type.Intersect([
    PaginationQuerySchema,
    Type.Object({
        orgId: Type.Integer({ minimum: 1 })
    })
]);
export type TListServicesQuery = Static<typeof ListServicesQuerySchema>;

export const CreateServiceBodySchema = Type.Object({
    orgId: Type.Integer({ minimum: 1 }),
    name: Type.String({ minLength: 2, maxLength: 100 }),
    slug: Type.Optional(Type.String({ minLength: 2, maxLength: 100 })),
    tier: Type.Optional(Type.Enum(ServiceTierEnum)),
    slaResponseMins: Type.Optional(Type.Integer({ minimum: 1, maximum: 1440 }))
});
export type TCreateServiceBody = Static<typeof CreateServiceBodySchema>;

export const UpdateServiceBodySchema = Type.Object({
    name: Type.Optional(Type.String({ minLength: 2, maxLength: 100 })),
    slug: Type.Optional(Type.String({ minLength: 2, maxLength: 100 })),
    tier: Type.Optional(Type.Enum(ServiceTierEnum)),
    slaResponseMins: Type.Optional(Type.Integer({ minimum: 1, maximum: 1440 }))
}, { minProperties: 1 });
export type TUpdateServiceBody = Static<typeof UpdateServiceBodySchema>;

export const ServiceResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        service: ServiceItemSchema
    })
});
export type TServiceResponse = Static<typeof ServiceResponseSchema>;

export const ListServicesResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        items: Type.Array(ServiceItemSchema),
        meta: PaginationMetaSchema
    })
});
export type TListServicesResponse = Static<typeof ListServicesResponseSchema>;

export const ServiceScheduleParamSchema = Type.Object({
    serviceId: Type.Integer({ minimum: 1 }),
    scheduleId: Type.Integer({ minimum: 1 })
});
export type TServiceScheduleParam = Static<typeof ServiceScheduleParamSchema>;

export const ScheduleItemSchema = Type.Object({
    id: Type.Integer({ minimum: 1 }),
    serviceId: Type.Integer({ minimum: 1 }),
    userId: Type.String(),
    priorityLevel: Type.Integer({ minimum: 1 }),
    shiftStart: Type.String(),
    shiftEnd: Type.String(),
    user: Type.Optional(Type.Object({
        id: Type.String(),
        name: Type.String(),
        email: Type.String(),
        isActive: Type.Boolean()
    }))
});
export type TScheduleItem = Static<typeof ScheduleItemSchema>;

export const CreateScheduleBodySchema = Type.Object({
    userId: Type.String({ minLength: 1 }),
    priorityLevel: Type.Optional(Type.Integer({ minimum: 1, maximum: 10 })),
    shiftStart: Type.String({ minLength: 10 }),
    shiftEnd: Type.String({ minLength: 10 })
});
export type TCreateScheduleBody = Static<typeof CreateScheduleBodySchema>;

export const UpdateScheduleBodySchema = Type.Object({
    userId: Type.Optional(Type.String({ minLength: 1 })),
    priorityLevel: Type.Optional(Type.Integer({ minimum: 1, maximum: 10 })),
    shiftStart: Type.Optional(Type.String({ minLength: 10 })),
    shiftEnd: Type.Optional(Type.String({ minLength: 10 }))
}, { minProperties: 1 });
export type TUpdateScheduleBody = Static<typeof UpdateScheduleBodySchema>;

export const ScheduleResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        schedule: ScheduleItemSchema
    })
});
export type TScheduleResponse = Static<typeof ScheduleResponseSchema>;

export const ListSchedulesResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        items: Type.Array(ScheduleItemSchema),
        meta: PaginationMetaSchema
    })
});
export type TListSchedulesResponse = Static<typeof ListSchedulesResponseSchema>;

export const CurrentOnCallResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        schedules: Type.Array(ScheduleItemSchema)
    })
});
export type TCurrentOnCallResponse = Static<typeof CurrentOnCallResponseSchema>;
