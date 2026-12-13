import { IMongoRepo } from './interfaces/IMongoRepo.js';
import { Model } from 'mongoose';
import { AuditLogs, IAuditLogs } from '../models/audit_logs.js';
import { TAuditLogEntry, TSuperAdminAlert } from '../../apps/admin/admin.types.js';
import { ISuperAdminAlert, SuperAdminAlerts } from '../models/super_admin_alert.js';
import { TListAuditLogsFilter, TListSuperAdminAlertsFilter, TPaginatedResult } from '../data.types.js';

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

    async listAuditLogs(filters: TListAuditLogsFilter): Promise<TPaginatedResult<IAuditLogs>> {
        const query: Record<string, unknown> = {};
        if(typeof filters.orgId === 'number') {
            query.orgId = filters.orgId;
        }
        if(filters.userId) {
            query.userId = filters.userId;
        }
        if(filters.method) {
            query.method = filters.method.toUpperCase();
        }
        if(typeof filters.responseStatusCode === 'number') {
            query.responseStatusCode = filters.responseStatusCode;
        }

        const [items, total] = await Promise.all([
            this.auditLogCollection
                .find(query)
                .sort({ requestTimeStamp: -1 })
                .skip(filters.skip)
                .limit(filters.limit)
                .lean<IAuditLogs[]>()
                .exec(),
            this.auditLogCollection.countDocuments(query)
        ]);

        return { items, total };
    }

    async createSuperAdminAlert(alertData: TSuperAdminAlert): Promise<void> {
        await this.superAdminAlertCollection.insertOne(alertData);
    }

    async createSuperAdminAlertBatch(alertData: TSuperAdminAlert[]): Promise<number> {
        if(alertData.length === 0) return 0;
        const inserted = await this.superAdminAlertCollection.insertMany(alertData, { ordered: false });

        return inserted.length;
    }

    async listSuperAdminAlerts(filters: TListSuperAdminAlertsFilter): Promise<TPaginatedResult<ISuperAdminAlert>> {
        const query: Record<string, unknown> = {};
        if(typeof filters.orgId === 'number') {
            query.orgId = filters.orgId;
        }
        if(typeof filters.isRead === 'boolean') {
            query.isRead = filters.isRead;
        }
        if(filters.severity) {
            query.severity = filters.severity;
        }

        const [items, total] = await Promise.all([
            this.superAdminAlertCollection
                .find(query)
                .sort({ createdAt: -1 })
                .skip(filters.skip)
                .limit(filters.limit)
                .lean<ISuperAdminAlert[]>()
                .exec(),
            this.superAdminAlertCollection.countDocuments(query)
        ]);

        return { items, total };
    }

    async markSuperAdminAlertRead(alertId: string, isRead: boolean): Promise<ISuperAdminAlert | null> {
        return this.superAdminAlertCollection
            .findByIdAndUpdate(alertId, { isRead }, { new: true })
            .lean<ISuperAdminAlert | null>()
            .exec();
    }

    async countAuditLogs(orgId?: number): Promise<number> {
        const filter = typeof orgId === 'number' ? { orgId } : {};
        return this.auditLogCollection.countDocuments(filter);
    }

    async countUnreadSuperAdminAlerts(orgId?: number): Promise<number> {
        const filter = typeof orgId === 'number' ? { orgId, isRead: false } : { isRead: false };
        return this.superAdminAlertCollection.countDocuments(filter);
    }
}