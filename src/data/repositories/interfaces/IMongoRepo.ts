import { TAuditLogEntry, TSuperAdminAlert } from '../../../apps/admin/admin.types.js';
import { TCreateRunbookInput, TCreateTimelineEntryInput, TListAuditLogsFilter, TListSuperAdminAlertsFilter, TPaginatedResult, TRunbookRecord, TTimelineRecord, TUpdateRunbookInput, TUpdateTimelineEntryInput } from '../../data.types.js';
import { IAuditLogs } from '../../models/audit_logs.js';
import { ISuperAdminAlert } from '../../models/super_admin_alert.js';

export interface IMongoRepo {
    createAuditLog(auditLogData: TAuditLogEntry): Promise<void>;
    createAuditLogsBatch(auditLogData: TAuditLogEntry[]): Promise<number>;
    countAuditLogs(orgId?: number): Promise<number>;
    listAuditLogs(filters: TListAuditLogsFilter): Promise<TPaginatedResult<IAuditLogs>>;

    createSuperAdminAlert(alertData: TSuperAdminAlert): Promise<void>;
    createSuperAdminAlertBatch(alertData: TSuperAdminAlert[]): Promise<number>;
    countUnreadSuperAdminAlerts(orgId?: number): Promise<number>;
    listSuperAdminAlerts(filters: TListSuperAdminAlertsFilter): Promise<TPaginatedResult<ISuperAdminAlert>>;
    markSuperAdminAlertRead(alertId: string, isRead: boolean): Promise<ISuperAdminAlert | null>;

    getByIncidentId(incidentId: number): Promise<TTimelineRecord | null>;
    appendEntry(incidentId: number, orgId: number, entry: TCreateTimelineEntryInput): Promise<TTimelineRecord>;
    updateEntry(incidentId: number, entryId: string, data: TUpdateTimelineEntryInput): Promise<TTimelineRecord | null>;
    removeEntry(incidentId: number, entryId: string): Promise<TTimelineRecord | null>;
    deleteByIncidentId(incidentId: number): Promise<boolean>;

    createRunbook(data: TCreateRunbookInput): Promise<TRunbookRecord>;
    listRunbooks(
        orgId: number,
        serviceId: number | undefined,
        skip: number,
        limit: number
    ): Promise<TPaginatedResult<TRunbookRecord>>;
    getRunbookById(runbookId: string): Promise<TRunbookRecord | null>;
    getOrgIdByRunbookId(runbookId: string): Promise<number | null>;
    updateRunbook(runbookId: string, data: TUpdateRunbookInput): Promise<TRunbookRecord | null>;
    deleteRunbook(runbookId: string): Promise<boolean>;
}