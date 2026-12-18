import { Type, Static } from 'typebox';
import { WorkerOptions } from 'bullmq';

export namespace JobTypes {
    export enum QueueNameEnum {
        REPORT = 'REPORT',
        AUDIT_LOG = 'AUDIT_LOG',
        SUPER_ADMIN_ALERT = 'SUPER_ADMIN_ALERT',
        CSV = 'CSV'
    }

    export enum JobTypeEnum {
        GENERATE_REPORT = 'GENERATE_REPORT',
        FLUSH_AUDIT_LOGS = 'FLUSH_AUDIT_LOGS',
        FLUSH_SUPER_ADMIN_ALERTS = 'FLUSH_SUPER_ADMIN_ALERTS',
        DOWNLOAD_CSV = 'DOWNLOAD_CSV',
        IMPORT_CSV = 'IMPORT_CSV'
    }

    export enum JobStatusEnum {
        WAIT = 'wait',
        DELAYED = 'delayed',
        ACTIVE = 'active',
        COMPLETED = 'completed',
        FAILED = 'failed',
        PAUSED = 'paused'
    }

    export const JobOptionsSchema = Type.Object({
        jobId: Type.Optional(Type.String()),
        attempts: Type.Optional(Type.Number()),
        delay: Type.Optional(Type.Number()),
        removeOnComplete: Type.Optional(Type.Union([Type.Object({ age: Type.Number() }), Type.Boolean()])),
        removeOnFail: Type.Optional(Type.Union([Type.Object({ age: Type.Number() }), Type.Boolean()]))
    });
    export type TJobOptions = Static<typeof JobOptionsSchema>;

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
        trigger: 'delayed' | 'threshold';
    };

    export type TFlushBatchResult = {
        flushedCount: number;
    };

    export interface TDownloadCsvJob {
        url: string;
        fileName: string;
    }

    export interface TImportCsvJob {
        filePath: string;
        importId: string;
    }

    export type TCsvJobData = TDownloadCsvJob | TImportCsvJob;

    export type TCsvJobResult = {
        filePath?: string;
        bytesDownloaded?: number;
        processedRecords?: number;
        sampledRecords?: number;
        insertedRecords?: number;
        skippedRecords?: number;
        failedRecords?: number;
    };
}

export type TBufferedBatchQueueConfig<T> = {
    queueName: JobTypes.QueueNameEnum;
    jobType: JobTypes.JobTypeEnum;
    bufferKey: string;
    batchSize: number;
    flushIntervalMs: number;
    insertBatch: (items: T[]) => Promise<number>;
    fallbackInsertOne: (item: T) => Promise<void>;
};

export type TBaseWorkerOptions<TResult> = Partial<WorkerOptions> & {
    shouldLogCompleted?: (result: TResult) => boolean;
};