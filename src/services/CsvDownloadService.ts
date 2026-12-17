import { createWriteStream } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import path from 'node:path';

export class CsvDownloadService {
    public static async download(url: string, fileName: string): Promise<string> {
        const downloadDir = path.resolve('../../storage/csv');
        await mkdir(downloadDir, { recursive: true });
        const filePath = path.join(downloadDir, fileName);
        const tempPath = `${filePath}.part`;

        try {
            const response = await fetch(url, {
                signal: AbortSignal.timeout(30 * 60 * 1000)
            });

            if (!response.ok || !response.body) {
                throw new Error('CSV download failed');
            }

            await pipeline(
                Readable.fromWeb(response.body as any),
                createWriteStream(tempPath)
            );

            await rename(tempPath, filePath);

            return filePath;

        } catch (error) {
            await rm(tempPath, { force: true });
            throw error;
        }
    }
}