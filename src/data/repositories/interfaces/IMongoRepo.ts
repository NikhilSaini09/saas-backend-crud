import { TAuditLogEntry, TSuperAdminAlert } from '../../../apps/admin/admin.types.js';

export interface IMongoRepo {
    createAuditLog(auditLogData: TAuditLogEntry): Promise<void>;
    createAuditLogsBatch(auditLogData: TAuditLogEntry[]): Promise<number>;
    createSuperAdminAlert(alertData: TSuperAdminAlert): Promise<void>;
    createSuperAdminAlertBatch(alertData: TSuperAdminAlert[]): Promise<number>;
    countAuditLogs(orgId?: number): Promise<number>;
    countUnreadSuperAdminAlerts(orgId?: number): Promise<number>;
}