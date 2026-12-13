import { Static, Type } from 'typebox';
import {
    PaginationMetaSchema,
    PaginationQuerySchema,
    RunbookStepTypeEnum,
    SeverityEnum,
    StatusEnum
} from '../../types/common.js';
import { TimelineDocumentSchema } from '../incidents/incident.types.js';

export const RunbookStepSchema = Type.Object({
    order: Type.Integer({ minimum: 1 }),
    title: Type.String({ minLength: 1, maxLength: 200 }),
    stepType: Type.Enum(RunbookStepTypeEnum),
    config: Type.Union([Type.Any(), Type.Null()])
});
export type TRunbookStep = Static<typeof RunbookStepSchema>;

export const RunbookItemSchema = Type.Object({
    id: Type.String(),
    orgId: Type.Integer({ minimum: 1 }),
    serviceId: Type.Integer({ minimum: 1 }),
    name: Type.String(),
    triggerSeverities: Type.Array(Type.Enum(SeverityEnum)),
    steps: Type.Array(RunbookStepSchema),
    createdAt: Type.String(),
    updatedAt: Type.String()
});
export type TRunbookItem = Static<typeof RunbookItemSchema>;

export const RunbookIdParamSchema = Type.Object({
    runbookId: Type.String({ minLength: 24, maxLength: 24 })
});
export type TRunbookIdParam = Static<typeof RunbookIdParamSchema>;

export const ListRunbooksQuerySchema = Type.Intersect([
    PaginationQuerySchema,
    Type.Object({
        orgId: Type.Integer({ minimum: 1 }),
        serviceId: Type.Optional(Type.Integer({ minimum: 1 }))
    })
]);
export type TListRunbooksQuery = Static<typeof ListRunbooksQuerySchema>;

export const CreateRunbookBodySchema = Type.Object({
    orgId: Type.Integer({ minimum: 1 }),
    serviceId: Type.Integer({ minimum: 1 }),
    name: Type.String({ minLength: 2, maxLength: 150 }),
    triggerSeverities: Type.Optional(Type.Array(Type.Enum(SeverityEnum))),
    steps: Type.Optional(Type.Array(RunbookStepSchema))
});
export type TCreateRunbookBody = Static<typeof CreateRunbookBodySchema>;

export const UpdateRunbookBodySchema = Type.Object({
    name: Type.Optional(Type.String({ minLength: 2, maxLength: 150 })),
    triggerSeverities: Type.Optional(Type.Array(Type.Enum(SeverityEnum))),
    steps: Type.Optional(Type.Array(RunbookStepSchema))
}, { minProperties: 1 });
export type TUpdateRunbookBody = Static<typeof UpdateRunbookBodySchema>;

export const ExecuteRunbookBodySchema = Type.Object({
    incidentId: Type.Integer({ minimum: 1 }),
    notes: Type.Optional(Type.String({ minLength: 1, maxLength: 1000 }))
});
export type TExecuteRunbookBody = Static<typeof ExecuteRunbookBodySchema>;

export const RunbookResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        runbook: RunbookItemSchema
    })
});
export type TRunbookResponse = Static<typeof RunbookResponseSchema>;

export const ListRunbooksResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        items: Type.Array(RunbookItemSchema),
        meta: PaginationMetaSchema
    })
});
export type TListRunbooksResponse = Static<typeof ListRunbooksResponseSchema>;

export const ExecuteRunbookResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        runbook: RunbookItemSchema,
        timeline: TimelineDocumentSchema
    })
});
export type TExecuteRunbookResponse = Static<typeof ExecuteRunbookResponseSchema>;
