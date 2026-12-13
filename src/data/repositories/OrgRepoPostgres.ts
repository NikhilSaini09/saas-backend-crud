import {
    TCreateOrganisationInput,
    TOrgMemberWithUser,
    TOrgWithMemberRole,
    TPaginatedResult,
    TPrismaOrganisation,
    TUpdateOrganisationInput
} from '../data.types.js';
import { OrgRole, PrismaClient } from '../models/prisma/generated/prisma-client-auth/index.js';
import { IOrgRepo } from './interfaces/IOrgRepo.js';

const ORG_MEMBER_USER_SELECT = {
    id: true,
    userId: true,
    orgId: true,
    role: true,
    joinedAt: true,
    user: {
        select: {
            id: true,
            name: true,
            email: true,
            systemRole: true,
            isActive: true
        }
    }
} as const;

export class OrgRepoPostgres implements IOrgRepo {
    private prismaClient: PrismaClient;

    constructor(prismaClient: PrismaClient) {
        this.prismaClient = prismaClient;
    }

    async createOrganisationWithOwner(data: TCreateOrganisationInput): Promise<TPrismaOrganisation> {
        return this.prismaClient.$transaction(async (tx) => {
            const org = await tx.organisation.create({
                data: {
                    name: data.name,
                    slug: data.slug,
                    ...(typeof data.monthlyAlertQuota === 'number'
                        ? { monthlyAlertQuota: data.monthlyAlertQuota }
                        : {})
                }
            });

            await tx.orgMember.create({
                data: {
                    orgId: org.id,
                    userId: data.ownerUserId,
                    role: OrgRole.OWNER
                }
            });

            return org;
        });
    }

    async listAllOrganisations(skip: number, limit: number): Promise<TPaginatedResult<TOrgWithMemberRole>> {
        const [items, total] = await Promise.all([
            this.prismaClient.organisation.findMany({
                orderBy: { id: 'asc' },
                skip,
                take: limit
            }),
            this.prismaClient.organisation.count()
        ]);

        return { items, total };
    }

    async listOrganisationsForUser(
        userId: string,
        skip: number,
        limit: number
    ): Promise<TPaginatedResult<TOrgWithMemberRole>> {
        const where = { userId };

        const [memberships, total] = await Promise.all([
            this.prismaClient.orgMember.findMany({
                where,
                orderBy: { orgId: 'asc' },
                skip,
                take: limit,
                select: {
                    role: true,
                    org: true
                }
            }),
            this.prismaClient.orgMember.count({ where })
        ]);

        return {
            items: memberships.map((membership) => ({
                ...membership.org,
                myRole: membership.role
            })),
            total
        };
    }

    async getOrganisationById(orgId: number): Promise<TPrismaOrganisation | null> {
        return this.prismaClient.organisation.findUnique({
            where: { id: orgId }
        });
    }

    async getOrganisationBySlug(slug: string): Promise<TPrismaOrganisation | null> {
        return this.prismaClient.organisation.findUnique({
            where: { slug }
        });
    }

    async updateOrganisation(orgId: number, data: TUpdateOrganisationInput): Promise<TPrismaOrganisation | null> {
        const existing = await this.prismaClient.organisation.findUnique({
            where: { id: orgId },
            select: { id: true }
        });
        if(!existing) {
            return null;
        }

        return this.prismaClient.organisation.update({
            where: { id: orgId },
            data
        });
    }

    async deleteOrganisation(orgId: number): Promise<boolean> {
        const existing = await this.prismaClient.organisation.findUnique({
            where: { id: orgId },
            select: { id: true }
        });
        if(!existing) {
            return false;
        }

        await this.prismaClient.organisation.delete({
            where: { id: orgId }
        });
        return true;
    }

    async listOrgMembers(orgId: number, skip: number, limit: number): Promise<TPaginatedResult<TOrgMemberWithUser>> {
        const where = { orgId };
        const [items, total] = await Promise.all([
            this.prismaClient.orgMember.findMany({
                where,
                orderBy: { id: 'asc' },
                skip,
                take: limit,
                select: ORG_MEMBER_USER_SELECT
            }),
            this.prismaClient.orgMember.count({ where })
        ]);

        return { items, total };
    }

    async getOrgMember(orgId: number, userId: string): Promise<TOrgMemberWithUser | null> {
        return this.prismaClient.orgMember.findUnique({
            where: {
                // eslint-disable-next-line camelcase
                userId_orgId: { userId, orgId }
            },
            select: ORG_MEMBER_USER_SELECT
        });
    }

    async addOrgMember(orgId: number, userId: string, role: OrgRole): Promise<TOrgMemberWithUser> {
        return this.prismaClient.orgMember.create({
            data: { orgId, userId, role },
            select: ORG_MEMBER_USER_SELECT
        });
    }

    async updateOrgMemberRole(orgId: number, userId: string, role: OrgRole): Promise<TOrgMemberWithUser | null> {
        const existing = await this.getOrgMember(orgId, userId);
        if(!existing) {
            return null;
        }

        return this.prismaClient.orgMember.update({
            where: {
                // eslint-disable-next-line camelcase
                userId_orgId: { userId, orgId }
            },
            data: { role },
            select: ORG_MEMBER_USER_SELECT
        });
    }

    async removeOrgMember(orgId: number, userId: string): Promise<boolean> {
        const result = await this.prismaClient.orgMember.deleteMany({
            where: { orgId, userId }
        });
        return result.count > 0;
    }

    async countOrgOwners(orgId: number): Promise<number> {
        return this.prismaClient.orgMember.count({
            where: {
                orgId,
                role: OrgRole.OWNER
            }
        });
    }
}
