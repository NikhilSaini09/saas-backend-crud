import { BaseWorker } from '../BaseWorker.js';
import { JobTypes } from '../job.types.js';
import { CsvProcessor } from './CsvProcessor.js';

export class CsvWorker extends BaseWorker<
    JobTypes.TCsvJobData,
    JobTypes.TCsvJobResult
> {

    constructor() {
        super(
            JobTypes.QueueNameEnum.CSV,
            CsvProcessor.process,
            {
                concurrency: 1
            }
        );
    }
}