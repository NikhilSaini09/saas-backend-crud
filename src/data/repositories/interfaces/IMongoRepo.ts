import { TAuditLogEntry, TSuperAdminAlert } from '../../../apps/admin/admin.types.js';
import { TListAuditLogsFilter, TListSuperAdminAlertsFilter, TPaginatedResult } from '../../data.types.js';
import { IAuditLogs } from '../../models/audit_logs.js';
import { ISuperAdminAlert } from '../../models/super_admin_alert.js';

export interface IMongoRepo {
    createAuditLog(auditLogData: TAuditLogEntry): Promise<void>;
    createAuditLogsBatch(auditLogData: TAuditLogEntry[]): Promise<number>;
    listAuditLogs(filters: TListAuditLogsFilter): Promise<TPaginatedResult<IAuditLogs>>;
    createSuperAdminAlert(alertData: TSuperAdminAlert): Promise<void>;
    createSuperAdminAlertBatch(alertData: TSuperAdminAlert[]): Promise<number>;
    listSuperAdminAlerts(filters: TListSuperAdminAlertsFilter): Promise<TPaginatedResult<ISuperAdminAlert>>;
    markSuperAdminAlertRead(alertId: string, isRead: boolean): Promise<ISuperAdminAlert | null>;
    countAuditLogs(orgId?: number): Promise<number>;
    countUnreadSuperAdminAlerts(orgId?: number): Promise<number>;
}