import { BaseWorker } from './BaseWorker.js';
import { BufferedBatchQueue } from './BufferedBatchQueue.js';
import { JobTypes } from './job.types.js';

export class BufferedBatchWorker<TItem> extends BaseWorker<
    JobTypes.TFlushBatchJobData,
    JobTypes.TFlushBatchResult
> {
    constructor(queueName: JobTypes.QueueNameEnum, batchQueue: BufferedBatchQueue<TItem>) {
        super(
            queueName,
            async () => {
                const flushedCount = await batchQueue.flushBatch();
                return { flushedCount };
            },
            { concurrency: 1 }
        );
    }
}
