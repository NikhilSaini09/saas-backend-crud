import { TIncidentReportSummary } from '../data.types.js';
import { PrismaClient } from '../models/prisma/generated/prisma-client-auth/index.js';
import { IAdminRepo } from './interfaces/IAdminRepo.js';

export class AdminRepoPostgres implements IAdminRepo {
    private prismaClient: PrismaClient;

    constructor(prismaClient: PrismaClient) {
        this.prismaClient = prismaClient;
    }

    async getIncidentSummaryReport(orgId?: number): Promise<TIncidentReportSummary> {
        const where = typeof orgId === 'number' ? { orgId } : undefined;

        const [totalIncidents, statusGroups, severityGroups] = await Promise.all([
            this.prismaClient.incident.count({ where }),
            this.prismaClient.incident.groupBy({
                by: ['status'],
                where,
                _count: { status: true }
            }),
            this.prismaClient.incident.groupBy({
                by: ['severity'],
                where,
                _count: { severity: true }
            })
        ]);

        const byStatus: Record<string, number> = {};
        for(const group of statusGroups) {
            byStatus[group.status] = group._count.status;
        }

        const bySeverity: Record<string, number> = {};
        for(const group of severityGroups) {
            bySeverity[group.severity] = group._count.severity;
        }

        return {
            orgId: typeof orgId === 'number' ? orgId : null,
            totalIncidents,
            byStatus,
            bySeverity
        };
    }
}