import { BaseQueue } from '../BaseQueue.js';
import { JobTypes } from '../job.types.js';

export class CsvQueue extends BaseQueue {
    constructor() {
        super(JobTypes.QueueNameEnum.CSV, {
            removeOnComplete: false,
            removeOnFail: {
                age: 86400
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