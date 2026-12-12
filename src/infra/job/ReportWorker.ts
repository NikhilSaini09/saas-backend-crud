import { Job } from 'bullmq';
import { BaseWorker } from './BaseWorker.js';
import { JobTypes } from './job.types.js';
import { AdminRepoProvider } from '../../data/factories/AdminRepoProvider.js';
import { MongoDbRepoProvider } from '../../data/factories/MongoDbRepoProvider.js';
import { cacheService } from '../cache/CacheService.js';
import { REPORT_CACHE_TTL_SECONDS } from '../../types/constants.js';

export class ReportWorker extends BaseWorker<
    JobTypes.TGenerateReportJobData,
    JobTypes.TReportJobResult
> {
    constructor() {
        super(
            JobTypes.QueueNameEnum.REPORT,
            async (job: Job<JobTypes.TGenerateReportJobData>) => {
                if(job.name !== JobTypes.JobTypeEnum.GENERATE_REPORT) {
                    throw new Error(`Unsupported report job type: ${job.name}`);
                }

                const orgId = job.data?.orgId;
                const adminRepo = AdminRepoProvider.getAdminRepo();
                const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();

                const [incidentSummary, totalAuditLogs, unreadSuperAdminAlerts] = await Promise.all([
                    adminRepo.getIncidentSummaryReport(orgId),
                    mongoRepo.countAuditLogs(orgId),
                    mongoRepo.countUnreadSuperAdminAlerts(orgId)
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

                const cacheKey = `reports:summary:${typeof orgId === 'number' ? orgId : 'all'}`;
                await cacheService.set(cacheKey, report, REPORT_CACHE_TTL_SECONDS);

                return report;
            },
            { concurrency: 2 }
        );
    }
}