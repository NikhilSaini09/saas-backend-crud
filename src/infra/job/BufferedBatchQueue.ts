import { appLogger } from '../../logger.js';
import { cacheService } from '../cache/CacheService.js';
import { BaseQueue } from './BaseQueue.js';
import { JobTypes, TBufferedBatchQueueConfig } from './job.types.js';

export class BufferedBatchQueue<T> extends BaseQueue {
    private readonly config: TBufferedBatchQueueConfig<T>;

    constructor(config: TBufferedBatchQueueConfig<T>) {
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

    public async enqueue(item: T): Promise<void> {
        const pushed = await cacheService.pushToBuffer(this.config.bufferKey, item);
        if(!pushed) {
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
                { jobId: `${this.config.jobType}:immediate`, removeOnComplete: true }
            );
        } catch(error) {
            appLogger.warn({ error, queueName: this.config.queueName },
                'Failed to enqueue immediate flush job; scheduled flush will drain buffer.'
            );
        }
    }

    public async flushBatch(): Promise<number> {
        const items = await cacheService.popBatchFromBuffer<T>(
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
        const items = await cacheService.popBatchFromBuffer<T>(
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