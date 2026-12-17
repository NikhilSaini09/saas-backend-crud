import { SystemRoleEnum } from '../../types/common.js';
import { TIncidentReportSummary, TOrgWithMemberRole, TPaginatedResult, TPrismaOrganisation, TPrismaUser, TUpdateOrganisationInput } from '../data.types.js';
import { OrgRole, Prisma, PrismaClient } from '../models/prisma/generated/prisma-client-auth/index.js';
import { IAdminRepo } from './interfaces/IAdminRepo.js';

export class AdminRepoPostgres implements IAdminRepo {
    private prismaClient: PrismaClient;

    constructor(prismaClient: PrismaClient) {
        this.prismaClient = prismaClient;
    }

    async listAllUsers(skip: number, limit: number, search?: string, role?: SystemRoleEnum, status?: string): Promise<TPaginatedResult<TPrismaUser>> {
        const normalizedStatus = status?.trim().toLowerCase();
        const isActiveFilter =
            normalizedStatus === 'active' || normalizedStatus === 'true'
                ? true
                : normalizedStatus === 'inactive' || normalizedStatus === 'false'
                    ? false
                    : undefined;
        const where: Prisma.UserWhereInput = {
            ...(search?.trim() && {
                name: {
                    startsWith: search.trim(),
                    mode: 'insensitive'
                }
            }),
            ...(role && { systemRole: role as SystemRoleEnum }),
            ...(isActiveFilter !== undefined && { isActive: isActiveFilter })
        };

        const [items, total] = await Promise.all([
            this.prismaClient.user.findMany({
                where,
                orderBy: {
                    createdAt: 'desc'
                },
                skip,
                take: limit,
                select: {
                    id: true,
                    name: true,
                    email: true,
                    systemRole: true,
                    isActive: true,
                    createdAt: true,
                    updatedAt: true
                }
            }),
            this.prismaClient.user.count({ where })
        ]);

        return { items, total };
    }

    async listAllOrganisations(skip: number, limit: number): Promise<TPaginatedResult<TOrgWithMemberRole>> {
        const [items, total] = await Promise.all([
            this.prismaClient.organisation.findMany({
                orderBy: {
                    id: 'asc'
                },
                skip,
                take: limit
            }),
            this.prismaClient.organisation.count()
        ]);

        return { items, total };
    }

    async countOrgOwners(orgId: number): Promise<number> {
        return this.prismaClient.orgMember.count({
            where: {
                orgId,
                role: OrgRole.OWNER
            }
        });
    }

    async updateOrganisation(orgId: number, data: TUpdateOrganisationInput): Promise<TPrismaOrganisation | null> {
        const existing = await this.prismaClient.organisation.findUnique({
            where: {
                id: orgId
            },
            select: {
                id: true
            }
        });
        if(!existing) {
            return null;
        }

        return this.prismaClient.organisation.update({
            where: {
                id: orgId
            },
            data
        });
    }

    async deleteOrganisation(orgId: number): Promise<boolean> {
        const existing = await this.prismaClient.organisation.findUnique({
            where: {
                id: orgId
            },
            select: {
                id: true
            }
        });
        if(!existing) {
            return false;
        }

        await this.prismaClient.organisation.delete({
            where: {
                id: orgId
            }
        });
        return true;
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