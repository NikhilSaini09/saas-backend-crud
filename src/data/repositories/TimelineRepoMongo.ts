import { Model } from 'mongoose';
import {
    TCreateTimelineEntryInput,
    TTimelineEntryData,
    TTimelineRecord,
    TUpdateTimelineEntryInput
} from '../data.types.js';
import { IncidentTimelines, IIncidentTimeline } from '../models/incident_timelines.js';
import { ITimelineRepo } from './interfaces/ITimelineRepo.js';
import { IncidentEventTypeEnum } from '../../types/common.js';

type TLeanTimelineDoc = {
    _id: unknown;
    incidentId: number;
    orgId: number;
    entries?: Array<{
        _id?: unknown;
        type: IncidentEventTypeEnum;
        actorUserId?: string | null;
        message: string;
        metadata?: unknown | null;
        createdAt?: Date;
        updatedAt?: Date;
    }>;
    createdAt: Date;
    updatedAt: Date;
};

const mapTimelineRecord = (doc: TLeanTimelineDoc): TTimelineRecord => ({
    _id: String(doc._id),
    incidentId: doc.incidentId,
    orgId: doc.orgId,
    entries: (doc.entries ?? []).map((entry): TTimelineEntryData => ({
        _id: String(entry._id ?? ''),
        type: entry.type,
        actorUserId: entry.actorUserId ?? null,
        message: entry.message,
        metadata: entry.metadata ?? null,
        createdAt: entry.createdAt ?? doc.createdAt,
        updatedAt: entry.updatedAt ?? doc.updatedAt
    })),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
});

export class TimelineRepoMongo implements ITimelineRepo {
    private timelineCollection: Model<IIncidentTimeline>;

    constructor() {
        this.timelineCollection = IncidentTimelines;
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
}
