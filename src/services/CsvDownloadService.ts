import { createWriteStream } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { Transform, Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import type { Job } from 'bullmq';
import {
    resolveSafeCsvPath,
    sanitizeCsvFileName,
    validateCsvDownloadUrl
} from '../helpers/csvHelper.js';
import type { JobTypes } from '../infra/job/job.types.js';
import {
    CSV_DOWNLOAD_PROGRESS_STEP_BYTES,
    CSV_DOWNLOAD_TIMEOUT_MS,
    CSV_STORAGE_DIR
} from '../types/constants.js';

export class CsvDownloadService {
    public static async download(
        url: string,
        fileName: string,
        job?: Job<JobTypes.TCsvJobData, JobTypes.TCsvJobResult>
    ): Promise<{ filePath: string; bytesDownloaded: number }> {
        const parsedUrl = validateCsvDownloadUrl(url);
        const safeFileName = sanitizeCsvFileName(fileName);
        await mkdir(CSV_STORAGE_DIR, { recursive: true });
        const filePath = resolveSafeCsvPath(safeFileName);
        const tempPath = `${filePath}.part`;

        let bytesDownloaded = 0;
        let lastReportedBytes = 0;

        try {
            const response = await fetch(parsedUrl.toString(), {
                signal: AbortSignal.timeout(CSV_DOWNLOAD_TIMEOUT_MS)
            });

            if(!response.ok || !response.body) {
                throw new Error(`CSV download failed with HTTP status ${response.status}`);
            }

            const contentLengthHeader = response.headers.get('content-length');
            const parsedLength = contentLengthHeader ? Number(contentLengthHeader) : Number.NaN;
            const totalBytes = Number.isFinite(parsedLength) && parsedLength > 0 ? parsedLength : null;

            const progressTracker = new Transform({
                transform(chunk: Buffer, _encoding, callback) {
                    bytesDownloaded += chunk.length;
                    if(job && bytesDownloaded - lastReportedBytes >= CSV_DOWNLOAD_PROGRESS_STEP_BYTES) {
                        lastReportedBytes = bytesDownloaded;
                        void job.updateProgress({
                            fileName: safeFileName,
                            bytesDownloaded,
                            totalBytes,
                            percent: totalBytes ? Math.min(100, Math.round((bytesDownloaded / totalBytes) * 100)) : null
                        });
                    }
                    callback(null, chunk);
                }
            });

            await pipeline(
                Readable.fromWeb(response.body as unknown as WebReadableStream),
                progressTracker,
                createWriteStream(tempPath)
            );

            await rename(tempPath, filePath);

            if(job) {
                await job.updateProgress({
                    fileName: safeFileName,
                    bytesDownloaded,
                    totalBytes: totalBytes ?? bytesDownloaded,
                    percent: 100
                });
            }

            return { filePath, bytesDownloaded };
        } catch(error) {
            await rm(tempPath, { force: true });
            throw error;
        }
    }
}