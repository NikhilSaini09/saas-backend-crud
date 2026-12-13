import { Job, Processor, Worker } from 'bullmq';
import { JobTypes, TBaseWorkerOptions } from './job.types.js';
import { bullmqRedisConfig } from '../../plugin/config.js';
import { appLogger } from '../../logger.js';

export class BaseWorker<TData, TResult> {
    protected worker: Worker<TData, TResult>;

    constructor(
        queueName: JobTypes.QueueNameEnum,
        processor: Processor<TData, TResult>,
        options?: TBaseWorkerOptions<TResult>
    ) {
        const { shouldLogCompleted, ...workerOptions } = options ?? {};

        this.worker = new Worker<TData, TResult>(queueName, processor, {
            connection: bullmqRedisConfig,
            concurrency: 2,
            ...workerOptions
        });

        this.worker.on('completed', (job: Job<TData, TResult>, result: TResult) => {
            if(shouldLogCompleted && !shouldLogCompleted(result)) {
                return;
            }
            appLogger.debug({ queueName, jobId: job.id, jobName: job.name, result }, 'BullMQ job completed.');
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