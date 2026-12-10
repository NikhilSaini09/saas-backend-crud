import { cacheService } from '../cache/CacheService.js';
import { appLogger } from '../../logger.js';
import { BaseQueue } from './BaseQueue.js';
import { JobTypes } from './job.types.js';

export type TBufferedBatchQueueConfig<TItem> = {
    queueName: JobTypes.QueueNameEnum;
    jobType: JobTypes.JobTypeEnum;
    bufferKey: string;
    batchSize: number;
    flushIntervalMs: number;
    insertBatch: (items: TItem[]) => Promise<number>;
    fallbackInsertOne: (item: TItem) => Promise<void>;
};

export class BufferedBatchQueue<TItem> extends BaseQueue {
    private readonly config: TBufferedBatchQueueConfig<TItem>;

    constructor(config: TBufferedBatchQueueConfig<TItem>) {
        super(config.queueName, {
            removeOnComplete: true,
            removeOnFail: { age: 86400 }
        });
        this.config = config;
    }

    public async registerFlushScheduler(): Promise<void> {
        const schedulerId = `${this.config.queueName.toLowerCase()}-batch-flusher`;
        await this.upsertScheduler(
            schedulerId,
            this.config.flushIntervalMs,
            this.config.jobType,
            { trigger: 'scheduler' } satisfies JobTypes.TFlushBatchJobData,
            { removeOnComplete: true }
        );
    }

    public async enqueue(item: TItem): Promise<void> {
        const pushed = await cacheService.pushToBuffer(this.config.bufferKey, item);
        if(!pushed) {
            // Fall back to direct Mongo insert if Redis buffer is unavailable.
            await this.config.fallbackInsertOne(item);
            return;
        }

        const bufferLength = await cacheService.getBufferLength(this.config.bufferKey);
        if(bufferLength >= this.config.batchSize) {
            await this.triggerImmediateFlush();
        }
    }

    public async triggerImmediateFlush(): Promise<void> {
        try {
            await this.addJobToQueue(
                this.config.jobType,
                { trigger: 'threshold' } satisfies JobTypes.TFlushBatchJobData,
                {
                    jobId: `${this.config.jobType}:immediate`,
                    removeOnComplete: true
                }
            );
        } catch(error) {
            appLogger.warn(
                { error, queueName: this.config.queueName },
                'Failed to enqueue immediate flush job; scheduled flush will drain buffer.'
            );
        }
    }

    public async flushBatch(): Promise<number> {
        const items = await cacheService.popBatchFromBuffer<TItem>(
            this.config.bufferKey,
            this.config.batchSize
        );
        if(items.length === 0) {
            return 0;
        }

        const insertedCount = await this.config.insertBatch(items);
        const remaining = await cacheService.getBufferLength(this.config.bufferKey);
        if(remaining > 0) {
            await this.triggerImmediateFlush();
        }

        return insertedCount;
    }

    public async flushRemainingOnShutdown(): Promise<number> {
        const items = await cacheService.popBatchFromBuffer<TItem>(
            this.config.bufferKey,
            this.config.batchSize
        );
        if(items.length === 0) {
            return 0;
        }

        const insertedCount = await this.config.insertBatch(items);
        const restCount = await this.flushRemainingOnShutdown();
        return insertedCount + restCount;
    }
}
