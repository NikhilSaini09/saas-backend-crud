import { TAuditLogEntry, TSuperAdminAlert } from '../../../apps/admin/admin.types.js';

export interface IMongoRepo {
    createAuditLog(auditLogData: TAuditLogEntry): Promise<void>;
    createAuditLogsBatch(auditLogsData: TAuditLogEntry[]): Promise<number>;
    createSuperAdminAlert(alertData: TSuperAdminAlert): Promise<void>;
    createSuperAdminAlertsBatch(alertsData: TSuperAdminAlert[]): Promise<number>;
    countAuditLogs(orgId?: number): Promise<number>;
    countUnreadSuperAdminAlerts(orgId?: number): Promise<number>;
}