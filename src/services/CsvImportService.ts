import { createReadStream } from 'node:fs';
import { parse } from 'csv-parse';

export class CsvImportService {

    public static async import(
        filePath: string,
        importId: string,
        job: any
    ) {

        const parser = createReadStream(filePath).pipe(
            parse({
                columns: true,
                // eslint-disable-next-line camelcase
                skip_empty_lines: true,
                trim: true
            })
        );

        const batchSize = 1000;

        let batch: Record<string, string>[] = [];
        let processed = 0;

        for await (const row of parser) {

            batch.push(row);

            if (batch.length >= batchSize) {

                await this.insertBatch(batch);

                processed += batch.length;
                batch = [];

                await job.updateProgress({
                    importId,
                    processed
                });
            }
        }

        if (batch.length > 0) {
            await this.insertBatch(batch);
            processed += batch.length;
        }

        return {
            processedRecords: processed
        };
    }

    private static async insertBatch(
        batch: Record<string, string>[]
    ): Promise<void> {

        // Validate and transform records.
        // Call your repository's bulk insertion method.
    }
}