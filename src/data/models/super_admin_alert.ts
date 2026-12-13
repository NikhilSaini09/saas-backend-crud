import mongoose, { Schema, Document } from 'mongoose';
import { SeverityEnum, SuperAdminAlertTypeEnum, SystemRoleEnum } from '../../types/common.js';

export interface ITargetResource {
    type: string;
    id: string;
}

export interface IDiff {
    before: unknown | null;
    after: unknown | null;
}

export interface ISuperAdminAlert extends Document {
    eventType: SuperAdminAlertTypeEnum;
    severity: SeverityEnum | null;
    actorUserEmail: string;
    actorSystemRole: SystemRoleEnum;
    orgId?: number | null;
    targetResource: ITargetResource;
    summary: string;
    diff?: IDiff;
    ip?: string;
    isRead: boolean;
    createdAt: Date;
    updatedAt: Date; 
}

const TargetResourceSchema = new Schema(
    {
        type: { type: String, required: true },
        id: { type: String, required: true }
    },
    { _id: false }
);

const DiffSchema = new Schema(
    {
        before: { type: Schema.Types.Mixed, default: null },
        after: { type: Schema.Types.Mixed, default: null }
    },
    { _id: false }
);

const SuperAdminAlertSchema = new Schema(
    {
        eventType: {
            type: String,
            enum: Object.values(SuperAdminAlertTypeEnum),
            required: true,
            index: true
        },
        severity: {
            type: String,
            enum: [...Object.values(SeverityEnum), null],
            default: SeverityEnum.SEV4
        },
        actorUserEmail: { type: String, required: true, index: true },
        actorSystemRole: {
            type: String,
            enum: Object.values(SystemRoleEnum),
            required: true
        },
        orgId: { type: Number, default: null, index: true },
        targetResource: {
            type: TargetResourceSchema,
            required: true
        },
        summary: { type: String, required: true },
        diff: {
            type: DiffSchema,
            required: false,
            default: null
        },
        ip: { type: String },
        isRead: { type: Boolean, default: false, index: true },
        createdAt: {
            type: Date,
            default: Date.now,
            expires: '31d'
        }
    },
    {
        collection: 'super_admin_alerts',
        timestamps: {
            createdAt: false,
            updatedAt: true
        }
    }
);

export const SuperAdminAlerts = mongoose.model<ISuperAdminAlert>(
    'SuperAdminAlerts',
    SuperAdminAlertSchema
);