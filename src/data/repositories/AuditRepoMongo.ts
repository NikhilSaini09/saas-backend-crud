import { IMongoRepo } from './interfaces/IMongoRepo.js';
import { Model } from 'mongoose';
import { AuditLogs, IAuditLogs } from '../models/audit_logs.js';
import { TAuditLogEntry, TSuperAdminAlert } from '../../apps/admin/admin.types.js';
import { ISuperAdminAlert, SuperAdminAlerts } from '../models/super_admin_alert.js';
import { IIncidentTimeline, IncidentTimelines } from '../models/incident_timelines.js';
import { IRunbook, Runbooks } from '../models/runbook.js';
import {
    mapRunbookRecord,
    mapTimelineRecord,
    TCreateRunbookInput,
    TCreateTimelineEntryInput,
    TLeanRunbookDoc,
    TLeanTimelineDoc,
    TListAuditLogsFilter,
    TListSuperAdminAlertsFilter,
    TPaginatedResult,
    TRunbookRecord,
    TTimelineRecord,
    TUpdateRunbookInput,
    TUpdateTimelineEntryInput
} from '../data.types.js';
import { isValidObjectId } from '../../utils/common.js';
import { getRunbookOrgCacheKey } from '../../utils/cache.js';
import { cacheService } from '../../infra/cache/CacheService.js';
import { ROLE_CACHE_TTL_SECONDS } from '../../types/constants.js';

export class AuditRepoMongo implements IMongoRepo {
    private auditLogCollection: Model<IAuditLogs>;
    private superAdminAlertCollection: Model<ISuperAdminAlert>;
    private timelineCollection: Model<IIncidentTimeline>;
    private runbookCollection: Model<IRunbook>;

    constructor() {
        this.auditLogCollection = AuditLogs;
        this.superAdminAlertCollection = SuperAdminAlerts;
        this.timelineCollection = IncidentTimelines;
        this.runbookCollection = Runbooks;
    }

    async createAuditLog(auditLogData: TAuditLogEntry): Promise<void> {
        await this.auditLogCollection.insertOne(auditLogData);
    }
    
    async createAuditLogsBatch(auditLogData: TAuditLogEntry[]): Promise<number> {
        if(auditLogData.length === 0) return 0;
        const inserted = await this.auditLogCollection.insertMany(auditLogData, { ordered: false });

        return inserted.length;
    }
    
    async countAuditLogs(orgId?: number): Promise<number> {
        const filter = typeof orgId === 'number' ? { orgId } : {};
        return this.auditLogCollection.countDocuments(filter);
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

    async countUnreadSuperAdminAlerts(orgId?: number): Promise<number> {
        const filter = typeof orgId === 'number' ? { orgId, isRead: false } : { isRead: false };
        return this.superAdminAlertCollection.countDocuments(filter);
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

    async getByIncidentId(incidentId: number): Promise<TTimelineRecord | null> {
        const doc = await this.timelineCollection
            .findOne({ incidentId })
            .lean<TLeanTimelineDoc | null>()
            .exec();

        return doc ? mapTimelineRecord(doc) : null;
    }

    async appendEntry(
        incidentId: number,
        orgId: number,
        entry: TCreateTimelineEntryInput
    ): Promise<TTimelineRecord> {
        const doc = await this.timelineCollection
            .findOneAndUpdate(
                { incidentId },
                {
                    $setOnInsert: { incidentId, orgId },
                    $push: {
                        entries: {
                            type: entry.type,
                            actorUserId: entry.actorUserId,
                            message: entry.message,
                            metadata: entry.metadata ?? null
                        }
                    }
                },
                { upsert: true, new: true }
            )
            .lean<TLeanTimelineDoc>()
            .exec();

        return mapTimelineRecord(doc);
    }

    async updateEntry(
        incidentId: number,
        entryId: string,
        data: TUpdateTimelineEntryInput
    ): Promise<TTimelineRecord | null> {
        const setFields: Record<string, unknown> = {};
        if(data.message !== undefined) {
            setFields['entries.$.message'] = data.message;
        }
        if(data.metadata !== undefined) {
            setFields['entries.$.metadata'] = data.metadata;
        }

        const doc = await this.timelineCollection
            .findOneAndUpdate(
                { incidentId, 'entries._id': entryId },
                { $set: setFields },
                { new: true }
            )
            .lean<TLeanTimelineDoc | null>()
            .exec();

        return doc ? mapTimelineRecord(doc) : null;
    }

    async removeEntry(incidentId: number, entryId: string): Promise<TTimelineRecord | null> {
        const doc = await this.timelineCollection
            .findOneAndUpdate(
                { incidentId, 'entries._id': entryId },
                { $pull: { entries: { _id: entryId } } },
                { new: true }
            )
            .lean<TLeanTimelineDoc | null>()
            .exec();

        return doc ? mapTimelineRecord(doc) : null;
    }

    async deleteByIncidentId(incidentId: number): Promise<boolean> {
        const result = await this.timelineCollection.deleteOne({ incidentId }).exec();
        return result.deletedCount > 0;
    }

    async createRunbook(data: TCreateRunbookInput): Promise<TRunbookRecord> {
        const created = await this.runbookCollection.create({
            orgId: data.orgId,
            serviceId: data.serviceId,
            name: data.name,
            triggerSeverities: data.triggerSeverities ?? [],
            steps: data.steps ?? []
        });

        return mapRunbookRecord(created.toObject() as TLeanRunbookDoc);
    }

    async listRunbooks(
        orgId: number,
        serviceId: number | undefined,
        skip: number,
        limit: number
    ): Promise<TPaginatedResult<TRunbookRecord>> {
        const query: Record<string, unknown> = { orgId };
        if(typeof serviceId === 'number') {
            query.serviceId = serviceId;
        }

        const [docs, total] = await Promise.all([
            this.runbookCollection
                .find(query)
                .sort({ updatedAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean<TLeanRunbookDoc[]>()
                .exec(),
            this.runbookCollection.countDocuments(query)
        ]);

        return {
            items: docs.map(mapRunbookRecord),
            total
        };
    }

    async getRunbookById(runbookId: string): Promise<TRunbookRecord | null> {
        if(!isValidObjectId(runbookId)) {
            return null;
        }

        const doc = await this.runbookCollection
            .findById(runbookId)
            .lean<TLeanRunbookDoc | null>()
            .exec();

        return doc ? mapRunbookRecord(doc) : null;
    }

    async getOrgIdByRunbookId(runbookId: string): Promise<number | null> {
        if(!isValidObjectId(runbookId)) {
            return null;
        }

        const cacheKey = getRunbookOrgCacheKey(runbookId);
        const cached = await cacheService.get<number>(cacheKey);
        if(cached !== null) {
            return cached;
        }

        const doc = await this.runbookCollection
            .findById(runbookId)
            .select({ orgId: 1 })
            .lean<{ orgId: number } | null>()
            .exec();

        const orgId = doc?.orgId ?? null;
        if(orgId !== null) {
            await cacheService.set(cacheKey, orgId, ROLE_CACHE_TTL_SECONDS);
        }
        return orgId;
    }

    async updateRunbook(runbookId: string, data: TUpdateRunbookInput): Promise<TRunbookRecord | null> {
        if(!isValidObjectId(runbookId)) {
            return null;
        }

        const doc = await this.runbookCollection
            .findByIdAndUpdate(runbookId, data, { new: true, runValidators: true })
            .lean<TLeanRunbookDoc | null>()
            .exec();

        return doc ? mapRunbookRecord(doc) : null;
    }

    async deleteRunbook(runbookId: string): Promise<boolean> {
        if(!isValidObjectId(runbookId)) {
            return false;
        }

        const result = await this.runbookCollection.findByIdAndDelete(runbookId).exec();
        return Boolean(result);
    }
}