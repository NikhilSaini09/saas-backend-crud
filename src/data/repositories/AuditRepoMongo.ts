import { IMongoRepo } from './interfaces/IMongoRepo.js';
import { Model } from 'mongoose';
import { AuditLogs, IAuditLogs } from '../models/audit_logs.js';
import { TAuditLogEntry, TSuperAdminAlert } from '../../apps/admin/admin.types.js';
import { ISuperAdminAlert, SuperAdminAlerts } from '../models/super_admin_alert.js';

export class AuditRepoMongo implements IMongoRepo {
    private auditLogCollection: Model<IAuditLogs>;
    private superAdminAlertCollection: Model<ISuperAdminAlert>;

    constructor() {
        this.auditLogCollection = AuditLogs;
        this.superAdminAlertCollection = SuperAdminAlerts;
    }

    async createAuditLog(auditLogData: TAuditLogEntry): Promise<void> {
        await this.auditLogCollection.insertOne(auditLogData);
    }

    async createAuditLogsBatch(auditLogData: TAuditLogEntry[]): Promise<number> {
        if(auditLogData.length === 0) return 0;
        const inserted = await this.auditLogCollection.insertMany(auditLogData, { ordered: false });

        return inserted.length;
    }

    async createSuperAdminAlert(alertData: TSuperAdminAlert): Promise<void> {
        await this.superAdminAlertCollection.insertOne(alertData);
    }

    async createSuperAdminAlertBatch(alertData: TSuperAdminAlert[]): Promise<number> {
        if(alertData.length === 0) return 0;
        const inserted = await this.superAdminAlertCollection.insertMany(alertData, { ordered: false });

        return inserted.length;
    }

    async countAuditLogs(orgId?: number): Promise<number> {
        const filter = typeof orgId === 'number' ? { orgId } : {};
        return this.auditLogCollection.countDocuments(filter);
    }

    async countUnreadSuperAdminAlerts(orgId?: number): Promise<number> {
        const filter= typeof orgId === 'number' ? { orgId, isRead: false } : { isRead: false };
        return this.superAdminAlertCollection.countDocuments(filter);
    }
}