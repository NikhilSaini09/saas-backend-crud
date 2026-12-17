import { BaseWorker } from '../BaseWorker.js';
import { JobTypes } from '../job.types.js';
import { CsvProcessor } from './CsvProcessor.js';
import { CSV_WORKER_CONCURRENCY, CSV_WORKER_LOCK_DURATION_MS } from '../../../types/constants.js';

export class CsvWorker extends BaseWorker<
    JobTypes.TCsvJobData,
    JobTypes.TCsvJobResult
> {

    constructor() {
        super(
            JobTypes.QueueNameEnum.CSV,
            CsvProcessor.process,
            {
                concurrency: CSV_WORKER_CONCURRENCY,
                lockDuration: CSV_WORKER_LOCK_DURATION_MS
            }
        );
    }
}