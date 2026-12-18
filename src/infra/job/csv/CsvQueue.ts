import { BaseQueue } from '../BaseQueue.js';
import { JobTypes } from '../job.types.js';
import { CSV_JOB_FAIL_RETENTION_SECONDS } from '../../../types/constants.js';

export class CsvQueue extends BaseQueue {
    constructor() {
        super(JobTypes.QueueNameEnum.CSV, {
            removeOnComplete: false,
            removeOnFail: {
                age: CSV_JOB_FAIL_RETENTION_SECONDS
            }
        });
    }

    public async downloadCsv(data: JobTypes.TDownloadCsvJob) {
        return this.addJobToQueue(JobTypes.JobTypeEnum.DOWNLOAD_CSV, data);
    }

    public async importCsv(data: JobTypes.TImportCsvJob) {
        return this.addJobToQueue(JobTypes.JobTypeEnum.IMPORT_CSV, data);
    }
}