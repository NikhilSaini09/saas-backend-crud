import { Job } from 'bullmq';
import { JobTypes } from '../job.types.js';
import { CsvDownloadService } from '../../../services/CsvDownloadService.js';
import { CsvImportService } from '../../../services/CsvImportService.js';

export class CsvProcessor {

    public static async process(
        job: Job<
            JobTypes.TCsvJobData,
            JobTypes.TCsvJobResult
        >
    ): Promise<JobTypes.TCsvJobResult> {

        switch (job.name) {

            case JobTypes.JobTypeEnum.DOWNLOAD_CSV: {

                const { url, fileName } = job.data as JobTypes.TDownloadCsvJob;

                const filePath = await CsvDownloadService.download(
                    url,
                    fileName
                );

                return { filePath };
            }

            case JobTypes.JobTypeEnum.IMPORT_CSV: {

                const { filePath, importId } = job.data as JobTypes.TImportCsvJob;

                return CsvImportService.import(
                    filePath,
                    importId,
                    job
                );
            }

            default:
                throw new Error(`Unknown CSV job: ${job.name}`);
        }
    }
}