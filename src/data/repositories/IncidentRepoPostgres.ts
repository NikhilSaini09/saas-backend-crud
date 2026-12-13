import {
    TCreateIncidentInput,
    TListIncidentsFilter,
    TPaginatedResult,
    TPrismaIncident,
    TUpdateIncidentInput
} from '../data.types.js';
import { IncidentStatus, PrismaClient } from '../models/prisma/generated/prisma-client-auth/index.js';
import { IIncidentRepo } from './interfaces/IIncidentRepo.js';

export class IncidentRepoPostgres implements IIncidentRepo {
    private prismaClient: PrismaClient;

    constructor(prismaClient: PrismaClient) {
        this.prismaClient = prismaClient;
    }

    async countMonthlyOrgIncidents(orgId: number, since: Date): Promise<number> {
        return this.prismaClient.incident.count({
            where: {
                orgId,
                triggeredAt: { gte: since }
            }
        });
    }

    async findOpenIncidentByFingerprint(serviceId: number, fingerprint: string): Promise<TPrismaIncident | null> {
        return this.prismaClient.incident.findFirst({
            where: {
                serviceId,
                fingerprint,
                status: {
                    not: IncidentStatus.RESOLVED
                }
            },
            orderBy: { triggeredAt: 'desc' }
        });
    }

    async findPrimaryOnCallUserId(serviceId: number, at: Date): Promise<string | null> {
        const schedule = await this.prismaClient.onCallSchedule.findFirst({
            where: {
                serviceId,
                shiftStart: { lte: at },
                shiftEnd: { gte: at },
                user: { isActive: true }
            },
            orderBy: [{ priorityLevel: 'asc' }, { shiftStart: 'asc' }],
            select: { userId: true }
        });

        return schedule?.userId ?? null;
    }

    async createIncident(data: TCreateIncidentInput): Promise<TPrismaIncident> {
        return this.prismaClient.incident.create({
            data: {
                orgId: data.orgId,
                serviceId: data.serviceId,
                assigneeId: data.assigneeId ?? null,
                fingerprint: data.fingerprint,
                title: data.title,
                ...(data.severity ? { severity: data.severity } : {})
            }
        });
    }

    async listIncidents(filters: TListIncidentsFilter): Promise<TPaginatedResult<TPrismaIncident>> {
        const where = {
            orgId: filters.orgId,
            ...(typeof filters.serviceId === 'number' ? { serviceId: filters.serviceId } : {}),
            ...(filters.status ? { status: filters.status } : {}),
            ...(filters.severity ? { severity: filters.severity } : {}),
            ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {})
        };

        const [items, total] = await Promise.all([
            this.prismaClient.incident.findMany({
                where,
                orderBy: { triggeredAt: 'desc' },
                skip: filters.skip,
                take: filters.limit
            }),
            this.prismaClient.incident.count({ where })
        ]);

        return { items, total };
    }

    async getIncidentById(incidentId: number): Promise<TPrismaIncident | null> {
        return this.prismaClient.incident.findUnique({
            where: { id: incidentId }
        });
    }

    async updateIncident(incidentId: number, data: TUpdateIncidentInput): Promise<TPrismaIncident | null> {
        const existing = await this.getIncidentById(incidentId);
        if(!existing) {
            return null;
        }

        return this.prismaClient.incident.update({
            where: { id: incidentId },
            data
        });
    }

    async deleteIncident(incidentId: number): Promise<boolean> {
        const existing = await this.getIncidentById(incidentId);
        if(!existing) {
            return false;
        }

        await this.prismaClient.incident.delete({
            where: { id: incidentId }
        });
        return true;
    }
}
