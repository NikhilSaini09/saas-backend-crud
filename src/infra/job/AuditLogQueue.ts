import { TAuditLogEntry } from '../../apps/admin/admin.types.js';
import { MongoDbRepoProvider } from '../../data/factories/MongoDbRepoProvider.js';
import { BufferedBatchQueue } from './BufferedBatchQueue.js';
import { JobTypes } from './job.types.js';

const AUDIT_LOG_BUFFER_KEY = 'buffer:audit_logs';
const AUDIT_LOG_BATCH_SIZE = 100;
const AUDIT_LOG_FLUSH_INTERVAL_MS = 5000;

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
