import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import {
    deriveCsvFileNameFromUrl,
    resolveSafeCsvPath,
    sanitizeCsvFileName,
    validateCsvDownloadUrl
} from '../../../helpers/csvHelper.js';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { TDownloadCsvBody, TDownloadCsvResponse } from '../csv.types.js';

export const downloadCsvHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        if(!request.server.csvQueue) {
            throw new AppError(
                'CSV background queue is not initialized.',
                httpConstants.HTTP_STATUS_SERVICE_UNAVAILABLE,
                ErrorCodeEnum.INTERNAL_SERVER_ERROR
            );
        }

        const { url, fileName } = request.body as TDownloadCsvBody;
        validateCsvDownloadUrl(url);

        const safeFileName = fileName ? sanitizeCsvFileName(fileName) : deriveCsvFileNameFromUrl(url);
        const targetPath = resolveSafeCsvPath(safeFileName);

        const job = await request.server.csvQueue.downloadCsv({
            url,
            fileName: safeFileName
        });

        const response: TDownloadCsvResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                jobId: String(job.id),
                status: 'queued',
                fileName: safeFileName,
                targetPath
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_ACCEPTED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'downloadCsvHandler');
    }
};
