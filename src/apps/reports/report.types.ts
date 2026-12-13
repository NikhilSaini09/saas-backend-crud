import { Static, Type } from 'typebox';
import { StatusEnum } from '../../types/common.js';

export const GenerateReportBodySchema = Type.Object({
    orgId: Type.Optional(Type.Integer({ minimum: 1 }))
});
export type TGenerateReportBody = Static<typeof GenerateReportBodySchema>;

export const ReportSummaryQuerySchema = Type.Object({
    orgId: Type.Optional(Type.Integer({ minimum: 1 })),
    refresh: Type.Optional(Type.Boolean())
});
export type TReportSummaryQuery = Static<typeof ReportSummaryQuerySchema>;

export const ReportJobParamSchema = Type.Object({
    jobId: Type.String({ minLength: 1 })
});
export type TReportJobParam = Static<typeof ReportJobParamSchema>;

export const ReportResultPayloadSchema = Type.Object({
    generatedAt: Type.String(),
    orgId: Type.Union([Type.Integer(), Type.Null()]),
    totalIncidents: Type.Integer({ minimum: 0 }),
    byStatus: Type.Record(Type.String(), Type.Integer()),
    bySeverity: Type.Record(Type.String(), Type.Integer()),
    totalAuditLogs: Type.Integer({ minimum: 0 }),
    unreadSuperAdminAlerts: Type.Integer({ minimum: 0 })
});
export type TReportResultPayload = Static<typeof ReportResultPayloadSchema>;

export const GenerateReportResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        jobId: Type.String(),
        status: Type.String(),
        orgId: Type.Union([Type.Integer(), Type.Null()])
    })
});
export type TGenerateReportResponse = Static<typeof GenerateReportResponseSchema>;

export const ReportSummaryResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        cached: Type.Boolean(),
        report: ReportResultPayloadSchema
    })
});
export type TReportSummaryResponse = Static<typeof ReportSummaryResponseSchema>;

export const ReportJobStatusResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        jobId: Type.String(),
        state: Type.String(),
        data: Type.Object({
            orgId: Type.Optional(Type.Integer()),
            requestedByUserId: Type.Optional(Type.String())
        }),
        result: Type.Union([ReportResultPayloadSchema, Type.Null()]),
        failedReason: Type.Union([Type.String(), Type.Null()])
    })
});
export type TReportJobStatusResponse = Static<typeof ReportJobStatusResponseSchema>;
