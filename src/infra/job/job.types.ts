import { Type, Static } from 'typebox';

export namespace JobTypes {
    export enum QueueNameEnum {
        REPORT = 'REPORT',
        AUDIT_LOG = 'AUDIT_LOG',
        SUPER_ADMIN_ALERT = 'SUPER_ADMIN_ALERT'
    }

    export enum JobTypeEnum {
        GENERATE_REPORT = 'GENERATE_REPORT',
        FLUSH_AUDIT_LOGS = 'FLUSH_AUDIT_LOGS',
        FLUSH_SUPER_ADMIN_ALERTS = 'FLUSH_SUPER_ADMIN_ALERTS'
    }

    export enum JobStatusEnum {
        WAIT = 'wait',
        DELAYED = 'delayed',
        ACTIVE = 'active',
        COMPLETED = 'completed',
        FAILED = 'failed',
        PAUSED = 'paused'
    }

    export const JobOptions = Type.Object({
        jobId: Type.Optional(Type.String()),
        attempts: Type.Optional(Type.Number()),
        delay: Type.Optional(Type.Number()),
        removeOnComplete: Type.Optional(Type.Union([Type.Boolean(), Type.Object({ age: Type.Number() })])),
        removeOnFail: Type.Optional(Type.Union([Type.Boolean(), Type.Object({ age: Type.Number() })]))
    });
    export type TJobOptions = Static<typeof JobOptions>;

    export type TGenerateReportJobData = {
        orgId?: number;
        requestedByUserId?: string;
    };

    export type TReportJobResult = {
        generatedAt: string;
        orgId: number | null;
        totalIncidents: number;
        byStatus: Record<string, number>;
        bySeverity: Record<string, number>;
        totalAuditLogs: number;
        unreadSuperAdminAlerts: number;
    };

    export type TFlushBatchJobData = {
        trigger: 'scheduler' | 'threshold';
    };

    export type TFlushBatchResult = {
        flushedCount: number;
    };
}