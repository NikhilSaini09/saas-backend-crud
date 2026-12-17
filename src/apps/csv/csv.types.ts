import { Static, Type } from 'typebox';
import { StatusEnum } from '../../types/common.js';

export const DownloadCsvBodySchema = Type.Object({
    url: Type.String({ minLength: 10 }),
    fileName: Type.Optional(Type.String({ minLength: 1, maxLength: 180 }))
});
export type TDownloadCsvBody = Static<typeof DownloadCsvBodySchema>;

export const DownloadCsvResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        jobId: Type.String(),
        status: Type.String(),
        fileName: Type.String(),
        targetPath: Type.String()
    })
});
export type TDownloadCsvResponse = Static<typeof DownloadCsvResponseSchema>;

export const UploadCsvQuerySchema = Type.Object({
    fileName: Type.Optional(Type.String({ minLength: 1, maxLength: 180 }))
});
export type TUploadCsvQuery = Static<typeof UploadCsvQuerySchema>;

export const UploadCsvBodySchema = Type.Object({
    fileName: Type.Optional(Type.String({ minLength: 1, maxLength: 180 }))
});
export type TUploadCsvBody = Static<typeof UploadCsvBodySchema>;

export const UploadCsvResponseSchema = Type.Object({
    status: Type.Enum(StatusEnum),
    result: Type.Object({
        jobId: Type.String(),
        importId: Type.String(),
        status: Type.String(),
        fileName: Type.String(),
        filePath: Type.String(),
        bytesUploaded: Type.Integer({ minimum: 0 }),
        source: Type.Union([Type.Literal('upload'), Type.Literal('storage')])
    })
});
export type TUploadCsvResponse = Static<typeof UploadCsvResponseSchema>;

export type TUploadedCsvMeta = {
    filePath: string;
    fileName: string;
    importId: string;
    bytesUploaded: number;
};
