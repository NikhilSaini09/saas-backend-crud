import { Job, Processor, Worker, WorkerOptions } from 'bullmq';
import { bullmqRedisConfig } from '../../plugin/config.js';
import { appLogger } from '../../logger.js';
import { JobTypes } from './job.types.js';

export class BaseWorker<TData = unknown, TResult = unknown> {
    protected worker: Worker<TData, TResult>;

    constructor(
        queueName: JobTypes.QueueNameEnum,
        processor: Processor<TData, TResult>,
        options?: Partial<WorkerOptions>
    ) {
        this.worker = new Worker<TData, TResult>(queueName, processor, {
            connection: bullmqRedisConfig,
            concurrency: 2,
            ...options
        });

        this.worker.on('completed', (job: Job<TData, TResult>) => {
            appLogger.debug({ queueName, jobId: job.id, jobName: job.name }, 'BullMQ job completed.');
        });

        this.worker.on('failed', (job: Job<TData, TResult> | undefined, err: Error) => {
            appLogger.error({ queueName, jobId: job?.id, jobName: job?.name, err }, 'BullMQ job failed.');
        });

        this.worker.on('error', (err: Error) => {
            appLogger.error({ queueName, err }, 'BullMQ worker error.');
        });
    }

    public async close(): Promise<void> {
        await this.worker.close();
    }
}
