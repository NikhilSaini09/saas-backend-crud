import { BaseWorker } from './BaseWorker.js';
import { BufferedBatchQueue } from './BufferedBatchQueue.js';
import { JobTypes } from './job.types.js';

export class BufferedBatchWorker<T> extends BaseWorker<
    JobTypes.TFlushBatchJobData,
    JobTypes.TFlushBatchResult
> {
    constructor(queueName: JobTypes.QueueNameEnum, batchQueue: BufferedBatchQueue<T>) {
        super(
            queueName,
            async () => {
                const flushedCount = await batchQueue.flushBatch();
                return { flushedCount };
            },
            {
                concurrency: 1,
                shouldLogCompleted: (result) => result.flushedCount > 0
            }
        );
    }
}