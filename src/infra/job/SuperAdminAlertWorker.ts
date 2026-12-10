import { TSuperAdminAlert } from '../../apps/admin/admin.types.js';
import { BufferedBatchWorker } from './BufferedBatchWorker.js';
import { JobTypes } from './job.types.js';
import { SuperAdminAlertQueue } from './SuperAdminAlertQueue.js';

export class SuperAdminAlertWorker extends BufferedBatchWorker<TSuperAdminAlert> {
    constructor(superAdminAlertQueue: SuperAdminAlertQueue) {
        super(JobTypes.QueueNameEnum.SUPER_ADMIN_ALERT, superAdminAlertQueue);
    }
}
