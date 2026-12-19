import crypto from 'node:crypto';
import { stat } from 'node:fs/promises';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { resolveSafeCsvPath, sanitizeCsvFileName } from '../../../helpers/csvHelper.js';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import {
    TUploadCsvBody,
    TUploadCsvQuery,
    TUploadCsvResponse
} from '../csv.types.js';
import { uploadedCsvMetaMap } from '../helpers/csvUploadHelper.js';

export const uploadCsvHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        if(!request.server.csvQueue) {
            throw new AppError(
                'CSV background queue is not initialized.',
                httpConstants.HTTP_STATUS_SERVICE_UNAVAILABLE,
                ErrorCodeEnum.INTERNAL_SERVER_ERROR
            );
        }

        const streamedUpload = uploadedCsvMetaMap.get(request);
        let filePath: string;
        let fileName: string;
        let importId: string;
        let bytesUploaded: number;
        let source: 'upload' | 'storage';

        if(streamedUpload) {
            filePath = streamedUpload.filePath;
            fileName = streamedUpload.fileName;
            importId = streamedUpload.importId;
            bytesUploaded = streamedUpload.bytesUploaded;
            source = 'upload';
        } else {
            const body = (request.body || {}) as TUploadCsvBody;
            const query = (request.query || {}) as TUploadCsvQuery;
            const requestedFileName = body.fileName || query.fileName;

            if(!requestedFileName) {
                throw new AppError(
                    'Stream a CSV body (text/csv or multipart/form-data) or specify a downloaded fileName.',
                    httpConstants.HTTP_STATUS_BAD_REQUEST,
                    ErrorCodeEnum.BAD_REQUEST
                );
            }

            fileName = sanitizeCsvFileName(requestedFileName);
            filePath = resolveSafeCsvPath(fileName);

            let fileStats;
            try {
                fileStats = await stat(filePath);
            } catch {
                throw new AppError(
                    `CSV file '${fileName}' does not exist in storage.`,
                    httpConstants.HTTP_STATUS_NOT_FOUND,
                    ErrorCodeEnum.NOT_FOUND
                );
            }

            if(!fileStats.isFile() || fileStats.size === 0) {
                throw new AppError(
                    `CSV file '${fileName}' is empty or unreadable.`,
                    httpConstants.HTTP_STATUS_BAD_REQUEST,
                    ErrorCodeEnum.BAD_REQUEST
                );
            }

            importId = crypto.randomUUID();
            bytesUploaded = fileStats.size;
            source = 'storage';
        }

        const job = await request.server.csvQueue.importCsv({
            filePath,
            importId
        });

        const response: TUploadCsvResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                jobId: String(job.id),
                importId,
                status: 'queued',
                fileName,
                filePath,
                bytesUploaded,
                source
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_ACCEPTED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'uploadCsvHandler');
    }
};
