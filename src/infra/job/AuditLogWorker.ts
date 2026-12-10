import { TAuditLogEntry } from '../../apps/admin/admin.types.js';
import { AuditLogQueue } from './AuditLogQueue.js';
import { BufferedBatchWorker } from './BufferedBatchWorker.js';
import { JobTypes } from './job.types.js';

export class AuditLogWorker extends BufferedBatchWorker<TAuditLogEntry> {
    constructor(auditLogQueue: AuditLogQueue) {
        super(JobTypes.QueueNameEnum.AUDIT_LOG, auditLogQueue);
    }
}
