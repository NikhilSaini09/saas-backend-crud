import crypto from 'node:crypto';
import { createReadStream } from 'node:fs';
import { parse } from 'csv-parse';
import type { Job } from 'bullmq';
import type { TCreateUserInput } from '../data/data.types.js';
import { AuthRepoProvider } from '../data/factories/AuthRepoProvider.js';
import { SystemRole } from '../data/models/prisma/generated/prisma-client-auth/index.js';
import type { JobTypes } from '../infra/job/job.types.js';
import { hashPassword } from '../plugin/crypto.js';
import {
    CSV_DB_INSERT_CHUNK_SIZE,
    CSV_DEFAULT_IMPORT_PASSWORD,
    CSV_PROGRESS_BATCH_INTERVAL,
    CSV_SAMPLE_BATCH_SIZE,
    EMAIL_REGEX
} from '../types/constants.js';
import { slugify } from '../utils/common.js';

const normalizeRowKeys = (row: Record<string, string>): Record<string, string> => {
    const normalized: Record<string, string> = {};
    for(const [key, value] of Object.entries(row)) {
        const cleanKey = key.trim().toLowerCase().replace(/[\s-]+/g, '_');
        if(typeof value === 'string') {
            normalized[cleanKey] = value.trim();
        }
    }
    return normalized;
};

const pickFirstValue = (normalized: Record<string, string>, keys: string[]): string => {
    for(const key of keys) {
        const val = normalized[key];
        if(val) {
            return val;
        }
    }
    return '';
};

const resolveActiveFlag = (normalized: Record<string, string>): boolean => {
    const rawFlag = pickFirstValue(normalized, [
        'is_active',
        'isactive',
        'active',
        'leave_status_as_of_june_30',
        'status'
    ]).toLowerCase();

    if(rawFlag === 'false' || rawFlag === '0' || rawFlag === 'inactive' || rawFlag === 'disabled' || rawFlag === 'ceased') {
        return false;
    }

    return true;
};

const mapCsvRowToUserInput = (
    rawRow: Record<string, string>,
    rowNumber: number,
    defaultPasswordHash: string
): TCreateUserInput | null => {
    const normalized = normalizeRowKeys(rawRow);
    const fullName = pickFirstValue(normalized, ['name', 'full_name', 'username']);
    const firstName = pickFirstValue(normalized, ['first_name', 'firstname', 'given_name']);
    const midInit = pickFirstValue(normalized, ['mid_init', 'middle_name']);
    const lastName = pickFirstValue(normalized, ['last_name', 'lastname', 'surname', 'family_name']);
    const agencyOrTitle = pickFirstValue(normalized, ['title_description', 'agency_name', 'job_title']);

    const resolvedName = fullName
        || [firstName, midInit, lastName].filter(Boolean).join(' ')
        || agencyOrTitle
        || `CSV Batch User ${rowNumber}`;

    if(!resolvedName.trim()) {
        return null;
    }

    const explicitEmail = pickFirstValue(normalized, ['email', 'e_mail', 'user_email']).toLowerCase();
    let email = '';

    if(EMAIL_REGEX.test(explicitEmail)) {
        email = explicitEmail;
    } else {
        const fingerprint = crypto
            .createHash('sha1')
            .update(JSON.stringify(normalized))
            .digest('hex')
            .slice(0, 10);
        const nameSlug = slugify(resolvedName).slice(0, 32) || 'csv-user';
        email = `${nameSlug}.${rowNumber}.${fingerprint}@csv-import.respo.dev`;
    }

    return {
        name: resolvedName.slice(0, 120),
        email,
        passwordHash: defaultPasswordHash,
        systemRole: SystemRole.USER,
        isActive: resolveActiveFlag(normalized)
    };
};

export class CsvImportService {
    public static async import(
        filePath: string,
        importId: string,
        job?: Job<JobTypes.TCsvJobData, JobTypes.TCsvJobResult>
    ): Promise<JobTypes.TCsvJobResult> {
        const authRepo = AuthRepoProvider.getAuthRepo();
        const defaultPasswordHash = await hashPassword(CSV_DEFAULT_IMPORT_PASSWORD);

        const parser = createReadStream(filePath).pipe(
            parse({
                columns: true,
                // eslint-disable-next-line camelcase
                skip_empty_lines: true,
                // eslint-disable-next-line camelcase
                relax_column_count: true,
                trim: true
            })
        );

        let processedRecords = 0;
        let sampledRecords = 0;
        let insertedRecords = 0;
        let skippedRecords = 0;
        let failedRecords = 0;

        let batchRowCount = 0;
        let batchCount = 0;
        let hasSampleForCurrentBatch = false;
        let pendingUsers: TCreateUserInput[] = [];

        const flushPendingUsers = async (): Promise<void> => {
            if(pendingUsers.length === 0) {
                return;
            }
            const chunk = pendingUsers;
            pendingUsers = [];
            const inserted = await authRepo.createUsersBatch(chunk);
            insertedRecords += inserted;
            skippedRecords += chunk.length - inserted;
        };

        for await (const rawRow of parser) {
            const row = rawRow as Record<string, string>;
            processedRecords += 1;
            batchRowCount += 1;

            // Sample exactly 1 representative row per 1,000-row batch and discard the rest to keep RAM constant.
            if(!hasSampleForCurrentBatch) {
                const candidate = mapCsvRowToUserInput(row, processedRecords, defaultPasswordHash);
                if(candidate) {
                    pendingUsers.push(candidate);
                    sampledRecords += 1;
                    hasSampleForCurrentBatch = true;
                }
            }

            if(batchRowCount >= CSV_SAMPLE_BATCH_SIZE) {
                if(!hasSampleForCurrentBatch) {
                    failedRecords += 1;
                }
                batchCount += 1;
                batchRowCount = 0;
                hasSampleForCurrentBatch = false;

                if(pendingUsers.length >= CSV_DB_INSERT_CHUNK_SIZE) {
                    await flushPendingUsers();
                }

                if(job && batchCount % CSV_PROGRESS_BATCH_INTERVAL === 0) {
                    await job.updateProgress({
                        importId,
                        processedRecords,
                        sampledRecords,
                        insertedRecords,
                        skippedRecords
                    });
                }
            }
        }

        // Count a partial final batch that did not yield any valid sample row.
        if(batchRowCount > 0 && !hasSampleForCurrentBatch) {
            failedRecords += 1;
        }

        await flushPendingUsers();

        if(job) {
            await job.updateProgress({
                importId,
                processedRecords,
                sampledRecords,
                insertedRecords,
                skippedRecords
            });
        }

        return {
            filePath,
            processedRecords,
            sampledRecords,
            insertedRecords,
            skippedRecords,
            failedRecords
        };
    }
}