import { constants as httpConstants } from 'http2';
import { AdminRepoProvider } from '../data/factories/AdminRepoProvider.js';
import { AuthRepoProvider } from '../data/factories/AuthRepoProvider.js';
import { MongoDbRepoProvider } from '../data/factories/MongoDbRepoProvider.js';
import { OrgRepoProvider } from '../data/factories/OrgRepoProvider.js';
import { cacheService } from '../infra/cache/CacheService.js';
import { JobTypes } from '../infra/job/job.types.js';
import { ReportJobQueue } from '../infra/job/ReportJobQueue.js';
import { ErrorCodeEnum, SystemRoleEnum, TUser } from '../types/common.js';
import { REPORT_CACHE_TTL_SECONDS } from '../types/constants.js';
import { getReportSummaryCacheKey } from '../utils/cacheUtil.js';
import { AppError } from '../utils/errorUtil.js';

export class ReportService {
    private async ensureSuperAdminForGlobalReport(caller: TUser, orgId?: number): Promise<void> {
        if(typeof orgId === 'number') {
            return;
        }

        if(caller.systemRole === SystemRoleEnum.SUPER_ADMIN) {
            const isSuperAdmin = await AuthRepoProvider.getAuthRepo().isUserSuperAdmin(caller.id);
            if(isSuperAdmin) {
                return;
            }
        }

        throw new AppError(
            'orgId is required for non-super-admin report requests',
            httpConstants.HTTP_STATUS_FORBIDDEN,
            ErrorCodeEnum.ACCESS_DENIED
        );
    }

    async enqueueReport(
        reportQueue: ReportJobQueue,
        caller: TUser,
        orgId?: number
    ): Promise<{ jobId: string; status: string; orgId: number | null }> {
        await this.ensureSuperAdminForGlobalReport(caller, orgId);

        if(typeof orgId === 'number') {
            const org = await OrgRepoProvider.getOrgRepo().getOrganisationById(orgId);
            if(!org) {
                throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
            }
        }

        const job = await reportQueue.addJobToQueue(JobTypes.JobTypeEnum.GENERATE_REPORT, {
            orgId,
            requestedByUserId: caller.id
        });

        return {
            jobId: String(job.id),
            status: 'queued',
            orgId: typeof orgId === 'number' ? orgId : null
        };
    }

    async getReportSummary(
        caller: TUser,
        orgId?: number,
        forceRefresh?: boolean
    ): Promise<{ report: JobTypes.TReportJobResult; cached: boolean }> {
        await this.ensureSuperAdminForGlobalReport(caller, orgId);

        const cacheKey = getReportSummaryCacheKey(orgId);
        if(!forceRefresh) {
            const cached = await cacheService.get<JobTypes.TReportJobResult>(cacheKey);
            if(cached) {
                return { report: cached, cached: true };
            }
        }

        if(typeof orgId === 'number') {
            const org = await OrgRepoProvider.getOrgRepo().getOrganisationById(orgId);
            if(!org) {
                throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
            }
        }

        const [incidentSummary, totalAuditLogs, unreadSuperAdminAlerts] = await Promise.all([
            AdminRepoProvider.getAdminRepo().getIncidentSummaryReport(orgId),
            MongoDbRepoProvider.getMongoDbRepo().countAuditLogs(orgId),
            MongoDbRepoProvider.getMongoDbRepo().countUnreadSuperAdminAlerts(orgId)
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
        return { report, cached: false };
    }

    async getReportJobStatus(
        reportQueue: ReportJobQueue,
        jobId: string,
        caller: TUser,
        requestedOrgId?: number
    ): Promise<{
        jobId: string;
        state: string;
        data: JobTypes.TGenerateReportJobData;
        result: JobTypes.TReportJobResult | null;
        failedReason: string | null;
    }> {
        const job = await reportQueue.getJobDetails(jobId);
        if(!job) {
            throw new AppError('Report job not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const jobOrgId = (job.data as JobTypes.TGenerateReportJobData | undefined)?.orgId;
        await this.ensureSuperAdminForGlobalReport(caller, typeof requestedOrgId === 'number' ? requestedOrgId : jobOrgId);

        if(typeof requestedOrgId === 'number' && jobOrgId !== requestedOrgId) {
            throw new AppError('Access denied for this report job', httpConstants.HTTP_STATUS_FORBIDDEN, ErrorCodeEnum.ACCESS_DENIED);
        }

        const state = await job.getState();
        return {
            jobId: String(job.id),
            state,
            data: job.data as JobTypes.TGenerateReportJobData,
            result: (job.returnvalue as JobTypes.TReportJobResult | undefined) ?? null,
            failedReason: job.failedReason ?? null
        };
    }
}

export const reportService = new ReportService();
