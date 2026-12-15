import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { TReportSummaryQuery, TReportSummaryResponse } from '../report.types.js';
import { ensureSuperAdminForGlobalReport } from '../helpers/ensureSuperAdminForReport.js';
import { getReportSummaryCacheKey } from '../../../utils/cache.js';
import { cacheService } from '../../../infra/cache/CacheService.js';
import { JobTypes } from '../../../infra/job/job.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { AdminRepoProvider } from '../../../data/factories/AdminRepoProvider.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { REPORT_CACHE_TTL_SECONDS } from '../../../types/constants.js';

export const getReportSummaryHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId, refresh } = request.query as TReportSummaryQuery;
        if(!request.curUser) {
            throw new AppError('Authorization failed', httpConstants.HTTP_STATUS_UNAUTHORIZED, ErrorCodeEnum.AUTHENTICATION_FAILED);
        }

        await ensureSuperAdminForGlobalReport(request.curUser, orgId);

        const cacheKey = getReportSummaryCacheKey(orgId);
        if(!refresh) {
            const cached = await cacheService.get<JobTypes.TReportJobResult>(cacheKey);
            if(cached) {
                const response: TReportSummaryResponse = {
                    status: StatusEnum.SUCCESS,
                    result: {
                        cached: true,
                        report: cached
                    }
                };

                return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
            }
        }

        if(typeof orgId === 'number') {
            const authRepo = AuthRepoProvider.getAuthRepo();
            const org = await authRepo.getOrganisationById(orgId);
            if(!org) {
                throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
            }
        }

        const adminRepo = AdminRepoProvider.getAdminRepo();
        const mondoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const [incidentSummary, totalAuditLogs, unreadSuperAdminAlerts] = await Promise.all([
            adminRepo.getIncidentSummaryReport(orgId),
            mondoRepo.countAuditLogs(orgId),
            mondoRepo.countUnreadSuperAdminAlerts(orgId)
        ]);

        const report: JobTypes.TReportJobResult = {
            generatedAt: new Date().toISOString(),
            orgId: incidentSummary.orgId,
            totalIncidents: incidentSummary.totalIncidents,
            byStatus: incidentSummary.byStatus,
            bySeverity: incidentSummary.bySeverity,
            totalAuditLogs,
            unreadSuperAdminAlerts
        };

        await cacheService.set(cacheKey, report, REPORT_CACHE_TTL_SECONDS);

        const response: TReportSummaryResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                cached: false,
                report
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'getReportSummaryHandler');
    }
};