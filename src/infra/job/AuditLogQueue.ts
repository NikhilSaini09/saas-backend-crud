import { BufferedBatchQueue } from './BufferedBatchQueue.js';
import { JobTypes } from './job.types.js';
import { TAuditLogEntry } from '../../apps/admin/admin.types.js';
import { AUDIT_LOG_BATCH_SIZE, AUDIT_LOG_BUFFER_KEY, AUDIT_LOG_FLUSH_INTERVAL_MS } from '../../types/constants.js';
import { MongoDbRepoProvider } from '../../data/factories/MongoDbRepoProvider.js';

export class AuditLogQueue extends BufferedBatchQueue<TAuditLogEntry> {
    constructor() {
        super({
            queueName: JobTypes.QueueNameEnum.AUDIT_LOG,
            jobType: JobTypes.JobTypeEnum.FLUSH_AUDIT_LOGS,
            bufferKey: AUDIT_LOG_BUFFER_KEY,
            batchSize: AUDIT_LOG_BATCH_SIZE,
            flushIntervalMs: AUDIT_LOG_FLUSH_INTERVAL_MS,
            insertBatch: async (items: TAuditLogEntry[]) => {
                const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
                const normalized = items.map((item) => ({
                    ...item,
                    requestTimeStamp: new Date(item.requestTimeStamp)
                }));
                return mongoRepo.createAuditLogsBatch(normalized);
            },
            fallbackInsertOne: async (item: TAuditLogEntry) => {
                const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
                await mongoRepo.createAuditLog({
                    ...item,
                    requestTimeStamp: new Date(item.requestTimeStamp)
                });
            }
        });
    }
}