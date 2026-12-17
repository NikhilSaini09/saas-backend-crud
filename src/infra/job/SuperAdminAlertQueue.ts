import { TSuperAdminAlert } from '../../apps/admin/admin.types.js';
import { MongoDbRepoProvider } from '../../data/factories/MongoDbRepoProvider.js';
import {
    REPORTS_SUMMARY_CACHE_PREFIX,
    SUPER_ADMIN_ALERT_BATCH_SIZE,
    SUPER_ADMIN_ALERT_BUFFER_KEY,
    SUPER_ADMIN_ALERT_FLUSH_INTERVAL_MS
} from '../../types/constants.js';
import { cacheService } from '../cache/CacheService.js';
import { BufferedBatchQueue } from './BufferedBatchQueue.js';
import { JobTypes } from './job.types.js';

export class SuperAdminAlertQueue extends BufferedBatchQueue<TSuperAdminAlert> {
    constructor() {
        super({
            queueName: JobTypes.QueueNameEnum.SUPER_ADMIN_ALERT,
            jobType: JobTypes.JobTypeEnum.FLUSH_SUPER_ADMIN_ALERTS,
            bufferKey: SUPER_ADMIN_ALERT_BUFFER_KEY,
            batchSize: SUPER_ADMIN_ALERT_BATCH_SIZE,
            flushIntervalMs: SUPER_ADMIN_ALERT_FLUSH_INTERVAL_MS,
            insertBatch: async (items: TSuperAdminAlert[]) => {
                const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
                const insertedCount = await mongoRepo.createSuperAdminAlertBatch(items);
                if(insertedCount > 0) {
                    await cacheService.deleteByPrefix(REPORTS_SUMMARY_CACHE_PREFIX);
                }
                return insertedCount;
            },
            fallbackInsertOne: async (item: TSuperAdminAlert) => {
                const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
                await mongoRepo.createSuperAdminAlert(item);
                await cacheService.deleteByPrefix(REPORTS_SUMMARY_CACHE_PREFIX);
            }
        });
    }
}