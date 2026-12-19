import { FastifyInstance, FastifyPluginAsync, HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../middleware/authenticateUserMiddleware.js';
import { checkSuperAdminMiddleware } from '../../middleware/checkSuperAdmin.js';
import { CSV_RAW_UPLOAD_CONTENT_TYPES, MAX_CSV_UPLOAD_BYTES } from '../../types/constants.js';
import {
    DownloadCsvBodySchema,
    DownloadCsvResponseSchema,
    UploadCsvBodySchema,
    UploadCsvQuerySchema,
    UploadCsvResponseSchema
} from './csv.types.js';
import { downloadCsvHandler } from './handlers/DownloadCsvHandler.js';
import { uploadCsvHandler } from './handlers/UploadCsvHandler.js';
import { streamMultipartCsvUpload, streamRawCsvUpload } from './helpers/csvUploadHelper.js';

const csvRoutes: RouteOptions[] = [
    {
        method: 'POST' as HTTPMethods,
        url: '/download',
        schema: {
            body: DownloadCsvBodySchema,
            response: {
                202: DownloadCsvResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkSuperAdminMiddleware
        ],
        handler: downloadCsvHandler
    },
    {
        method: 'POST' as HTTPMethods,
        url: '/upload',
        bodyLimit: MAX_CSV_UPLOAD_BYTES,
        schema: {
            querystring: UploadCsvQuerySchema,
            body: UploadCsvBodySchema,
            response: {
                202: UploadCsvResponseSchema
            }
        },
        onRequest: [
            authenticateUserMiddleware,
            checkSuperAdminMiddleware
        ],
        handler: uploadCsvHandler
    }
];

export const csvRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    server.addContentTypeParser([...CSV_RAW_UPLOAD_CONTENT_TYPES], streamRawCsvUpload);
    server.addContentTypeParser('multipart/form-data', streamMultipartCsvUpload);

    csvRoutes.forEach((route: RouteOptions) => {
        server.route(route);
    });
};
