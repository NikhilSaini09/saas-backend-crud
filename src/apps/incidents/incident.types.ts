import { Static, Type } from 'typebox';
import {
    IncidentEventTypeEnum,
    IncidentStatusEnum,
    PaginationMetaSchema,
    PaginationQuerySchema,
    SeverityEnum,
    StatusEnum
} from '../../types/common.js';

export const TimelineEntryItemSchema = Type.Object({
    id: Type.String(),
    type: Type.Enum(IncidentEventTypeEnum),
    actorUserId: Type.Union([Type.String(), Type.Null()]),
    message: Type.String(),
    metadata: Type.Any(),
    createdAt: Type.String(),
    updatedAt: Type.String()
});
export type TTimelineEntryItem = Static<typeof TimelineEntryItemSchema>;

export const TimelineDocumentSchema = Type.Object({
    id: Type.String(),
    incidentId: Type.Integer({ minimum: 1 }),
    orgId: Type.Integer({ minimum: 1 }),
    entries: Type.Array(TimelineEntryItemSchema),
    createdAt: Type.String(),
    updatedAt: Type.String()
});
export type TTimelineDocument = Static<typeof TimelineDocumentSchema>;

export const IncidentItemSchema = Type.Object({
    id: Type.Integer({ minimum: 1 }),
    orgId: Type.Integer({ minimum: 1 }),
    serviceId: Type.Integer({ minimum: 1 }),
    assigneeId: Type.Union([Type.String(), Type.Null()]),
    fingerprint: Type.String(),
    title: Type.String(),
    severity: Type.Enum(SeverityEnum),
    status: Type.Enum(IncidentStatusEnum),
    triggeredAt: Type.String(),
    acknowledgedAt: Type.Union([Type.String(), Type.Null()]),
    resolvedAt: Type.Union([Type.String(), Type.Null()])
});
export type TIncidentItem = Static<typeof IncidentItemSchema>;

export const ListIncidentsQuerySchema = Type.Intersect([
    PaginationQuerySchema,
    Type.Object({
        orgId: Type.Integer({ minimum: 1 }),
        serviceId: Type.Optional(Type.Integer({ minimum: 1 })),
        status: Type.Optional(Type.Enum(IncidentStatusEnum)),
        severity: Type.Optional(Type.Enum(SeverityEnum)),
        assigneeId: Type.Optional(Type.String({ minLength: 1 }))
    })
]);
export type TListIncidentsQuery = Static<typeof ListIncidentsQuerySchema>;

export const CreateIncidentBodySchema = Type.Object({
    orgId: Type.Integer({ minimum: 1 }),
    serviceId: Type.Integer({ minimum: 1 }),
    title: Type.String({ minLength: 3, maxLength: 300 }),
    fingerprint: Type.Optional(Type.String({ minLength: 1, maxLength: 200 })),
    severity: Type.Optional(Type.Enum(SeverityEnum)),
    assigneeId: Type.Optional(Type.Union([Type.String({ minLength: 1 }), Type.Null()])),
    source: Type.Optional(Type.String({ minLength: 1, maxLength: 50 })),
    rawPayload: Type.Optional(Type.Any())
});
export type TCreateIncidentBody = Static<typeof CreateIncidentBodySchema>;

export const UpdateIncidentBodySchema = Type.Object({
    title: Type.Optional(Type.String({ minLength: 3, maxLength: 300 })),
    severity: Type.Optional(Type.Enum(SeverityEnum)),
    status: Type.Optional(Type.Enum(IncidentStatusEnum)),
    assigneeId: Type.Optional(Type.Union([Type.String({ minLength: 1 }), Type.Null()]))
}, { minProperties: 1 });
export type TUpdateIncidentBody = Static<typeof UpdateIncidentBodySchema>;

export const IncidentActionBodySchema = Type.Object({
    message: Type.Optional(Type.String({ minLength: 1, maxLength: 1000 }))
});
export type TIncidentActionBody = Static<typeof IncidentActionBodySchema>;

export const CreateIncidentResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        deduplicated: Type.Boolean(),
        incident: IncidentItemSchema,
        timeline: TimelineDocumentSchema
    })
});
export type TCreateIncidentResponse = Static<typeof CreateIncidentResponseSchema>;

export const IncidentResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        incident: IncidentItemSchema
    })
});
export type TIncidentResponse = Static<typeof IncidentResponseSchema>;

export const IncidentDetailResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        incident: IncidentItemSchema,
        timeline: Type.Union([TimelineDocumentSchema, Type.Null()])
    })
});
export type TIncidentDetailResponse = Static<typeof IncidentDetailResponseSchema>;

export const ListIncidentsResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        items: Type.Array(IncidentItemSchema),
        meta: PaginationMetaSchema
    })
});
export type TListIncidentsResponse = Static<typeof ListIncidentsResponseSchema>;

export const TimelineEntryParamSchema = Type.Object({
    incidentId: Type.Integer({ minimum: 1 }),
    entryId: Type.String({ minLength: 24, maxLength: 24 })
});
export type TTimelineEntryParam = Static<typeof TimelineEntryParamSchema>;

export const AddTimelineEntryBodySchema = Type.Object({
    type: Type.Optional(Type.Enum(IncidentEventTypeEnum)),
    message: Type.String({ minLength: 1, maxLength: 2000 }),
    metadata: Type.Optional(Type.Any())
});
export type TAddTimelineEntryBody = Static<typeof AddTimelineEntryBodySchema>;

export const UpdateTimelineEntryBodySchema = Type.Object({
    message: Type.Optional(Type.String({ minLength: 1, maxLength: 2000 })),
    metadata: Type.Optional(Type.Any())
}, { minProperties: 1 });
export type TUpdateTimelineEntryBody = Static<typeof UpdateTimelineEntryBodySchema>;

export const TimelineResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        timeline: TimelineDocumentSchema
    })
});
export type TTimelineResponse = Static<typeof TimelineResponseSchema>;
