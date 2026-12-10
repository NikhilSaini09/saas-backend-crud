import mongoose, { Schema, Document } from 'mongoose';
export interface IAuditLogs extends Document {
    ipAddress: string,
    userAgent: string | null,
    host: string | null;
    userId: string;
    method: string;
    path: string;
    url: string;
    orgId: number | null;
    contentType: string | null;
    updateObject: unknown | null;
    responseStatusCode: number | null;
    requestTimeStamp: Date;
    responseTimeMS: number;
    userName: string;
    userEmail: string;
    userSystemRole: string;
    createdAt: Date;
    updatedAt: Date;
}

const AuditLogSchema = new Schema(
    {
        ipAddress: { type: String, required: true, index: true },
        userAgent: { type: String },
        host: { type: String },
        userId: { type: String, required: true, index: true },
        method: { type: String, required: true },
        path: { type: String, required: true, index: true },
        url: { type: String, required: true },
        orgId: { type: Number, default: null },
        contentType: { type: String },
        updateObject: { type: Schema.Types.Mixed },
        responseStatusCode: { type: Number, index: true },
        requestTimeStamp: { type: Date, required: true },
        responseTimeMS: { type: Number, required: true },
        userName: { type: String, required: true, index: true },
        userEmail: { type: String, required: true },
        userSystemRole: { type: String, required: true },
        createdAt: {
            type: Date,
            default: Date.now,
            expires: '30d'
        }
    },
    {
        collection: 'audit_logs',
        timestamps: {
            createdAt: false,
            updatedAt: true
        }
    }
);

AuditLogSchema.index({ createdAt: -1, responseStatusCode: 1 });
AuditLogSchema.index({ orgId: 1, createdAt: -1 });

export const AuditLogs = mongoose.model<IAuditLogs>(
    'AuditLogs',
    AuditLogSchema
);