import { HTTPMethods, RouteOptions } from 'fastify';
import { authenticateUserMiddleware } from '../../../middleware/authenticateUserMiddleware.js';
import { checkAccessMiddleware } from '../../../middleware/checkAccessMiddleware.js';
import { AccessLevelEnum, OrgIdQuerySchema, ResourceEnum } from '../../../types/common.js';
import { generateReportHandler } from '../handlers/GenerateReportHandler.js';
import { getReportJobStatusHandler } from '../handlers/GetReportJobStatusHandler.js';
import { getReportSummaryHandler } from '../handlers/GetReportSummaryHandler.js';
import {
    GenerateReportBodySchema,
    GenerateReportResponseSchema,
    ReportJobParamSchema,
    ReportJobStatusResponseSchema,
    ReportSummaryQuerySchema,
    ReportSummaryResponseSchema
} from '../report.types.js';

export const reportRoutes: RouteOptions[] = [
    {
        method: 'POST' as HTTPMethods,
        url: '/generate',
        schema: {
            body: GenerateReportBodySchema,
            response: {
                202: GenerateReportResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.CREATE, ResourceEnum.REPORTS)
        ],
        handler: generateReportHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/summary',
        schema: {
            querystring: ReportSummaryQuerySchema,
            response: {
                200: ReportSummaryResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.REPORTS)
        ],
        handler: getReportSummaryHandler
    },
    {
        method: 'GET' as HTTPMethods,
        url: '/jobs/:jobId',
        schema: {
            params: ReportJobParamSchema,
            querystring: OrgIdQuerySchema,
            response: {
                200: ReportJobStatusResponseSchema
            }
        },
        preHandler: [
            authenticateUserMiddleware,
            checkAccessMiddleware(AccessLevelEnum.READ, ResourceEnum.REPORTS)
        ],
        handler: getReportJobStatusHandler
    }
];
