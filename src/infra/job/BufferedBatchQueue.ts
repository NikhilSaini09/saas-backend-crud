import { appLogger } from '../../logger.js';
import { cacheService } from '../cache/CacheService.js';
import { BaseQueue } from './BaseQueue.js';
import { JobTypes, TBufferedBatchQueueConfig } from './job.types.js';

export class BufferedBatchQueue<T> extends BaseQueue {
    private readonly config: TBufferedBatchQueueConfig<T>;

    constructor(config: TBufferedBatchQueueConfig<T>) {
        super(config.queueName, {
            removeOnComplete: false,
            removeOnFail: { age: 86400 }
        });
        this.config = config;
    }

    private getScheduleFlagKey(): string {
        return `${this.config.bufferKey}:flush_scheduled`;
    }

    private getImmediateFlagKey(): string {
        return `${this.config.bufferKey}:immediate_flush_pending`;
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
            return;
        }

        await this.scheduleDelayedFlush();
    }

    public async scheduleDelayedFlush(): Promise<void> {
        try {
            const flagTtlSeconds = Math.max(10, Math.ceil(this.config.flushIntervalMs / 1000) + 10);
            const acquired = await cacheService.acquireFlushScheduleFlag(
                this.getScheduleFlagKey(),
                flagTtlSeconds
            );
            if(!acquired) {
                return;
            }

            await this.addJobToQueue(
                this.config.jobType,
                { trigger: 'delayed' } satisfies JobTypes.TFlushBatchJobData,
                {
                    delay: this.config.flushIntervalMs,
                    removeOnComplete: false
                }
            );
        } catch(error) {
            appLogger.warn(
                { error, queueName: this.config.queueName },
                'Failed to schedule delayed batch flush.'
            );
        }
    }

    public async triggerImmediateFlush(): Promise<void> {
        try {
            const acquired = await cacheService.acquireFlushScheduleFlag(
                this.getImmediateFlagKey(),
                15
            );
            if(!acquired) {
                return;
            }

            await this.addJobToQueue(
                this.config.jobType,
                { trigger: 'threshold' } satisfies JobTypes.TFlushBatchJobData,
                { jobId: `${this.config.jobType}:immediate`, removeOnComplete: false }
            );
        } catch(error) {
            appLogger.warn(
                { error, queueName: this.config.queueName },
                'Failed to enqueue immediate flush job.'
            );
        }
    }

    public async flushBatch(): Promise<number> {
        await Promise.all([
            cacheService.clearFlushScheduleFlag(this.getScheduleFlagKey()),
            cacheService.clearFlushScheduleFlag(this.getImmediateFlagKey())
        ]);

        const items = await cacheService.popBatchFromBuffer<T>(
            this.config.bufferKey,
            this.config.batchSize
        );
        if(items.length === 0) {
            return 0;
        }

        const insertedCount = await this.config.insertBatch(items);
        const remaining = await cacheService.getBufferLength(this.config.bufferKey);
        if(remaining >= this.config.batchSize) {
            await this.triggerImmediateFlush();
        } else if(remaining > 0) {
            await this.scheduleDelayedFlush();
        }

        return insertedCount;
    }

    public async flushRemainingOnShutdown(): Promise<number> {
        await Promise.all([
            cacheService.clearFlushScheduleFlag(this.getScheduleFlagKey()),
            cacheService.clearFlushScheduleFlag(this.getImmediateFlagKey())
        ]);
        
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