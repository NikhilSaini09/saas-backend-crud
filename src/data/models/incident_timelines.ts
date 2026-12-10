import mongoose, { Schema, Document } from 'mongoose';
import { IncidentEventTypeEnum } from '../../types/common.js';

export interface ITimelineEntry {
    type: IncidentEventTypeEnum;
    actorUserId: string | null;
    message: string;
    metadata: unknown | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface IIncidentTimeline extends Document {
    incidentId: number;
    orgId: number;
    entries: ITimelineEntry[];
    createdAt: Date;
    updatedAt: Date;
}

const TimelineEntrySchema = new Schema(
    {
        type: {
            type: String,
            enum: Object.values(IncidentEventTypeEnum),
            required: true
        },
        actorUserId: { type: String, default: null },
        message: { type: String, required: true },
        metadata: { type: Schema.Types.Mixed, default: null },
    },
    {
        _id: true,
        timestamps: true
    }
);

const IncidentTimelineSchema = new Schema(
    {
        incidentId: { type: Number, required: true, unique: true },
        orgId: { type: Number, required: true, index: true },
        entries: {
            type: [TimelineEntrySchema],
            default: []
        }
    },
    {
        collection: 'incident_timelines',
        timestamps: true
    }
);

export const IncidentTimelines = mongoose.model<IIncidentTimeline>(
    'IncidentTimelines',
    IncidentTimelineSchema
);