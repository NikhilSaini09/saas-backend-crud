import { cacheService } from '../../infra/cache/CacheService.js';
import { SystemRoleEnum } from '../../types/common.js';
import { ROLE_CACHE_TTL_SECONDS, SUPER_ADMIN_ID_CACHE_KEY } from '../../types/constants.js';
import {
    getIncidentOrgCacheKey,
    getOrgMemberCacheKey,
    getScheduleOrgCacheKey,
    getServiceOrgCacheKey,
    getSuperAdminCacheKey
} from '../../utils/cache.js';
import {
    TAuthUserWithPassword,
    TCachedOrgMembership,
    TCreateIncidentInput,
    TCreateOrganisationInput,
    TCreateRefreshTokenInput,
    TCreateScheduleInput,
    TCreateServiceInput,
    TCreateUserInput,
    TListIncidentsFilter,
    TOrgMemberWithUser,
    TOrgWithMemberRole,
    TPaginatedResult,
    TPrismaIncident,
    TPrismaOnCallSchedule,
    TPrismaOrganisation,
    TPrismaService,
    TPrismaUser,
    TRotateRefreshSession,
    TUpdateIncidentInput,
    TUpdateScheduleInput,
    TUpdateServiceInput
} from '../data.types.js';
import { IncidentStatus, OrgRole, PrismaClient } from '../models/prisma/generated/prisma-client-auth/index.js';
import { IAuthRepo } from './interfaces/IAuthRepo.js';

export class AuthRepoPostgres implements IAuthRepo {
    private prismaClient: PrismaClient;

    constructor(prismaClient: PrismaClient) {
        this.prismaClient = prismaClient;
    }

    async getSuperAdminClientRoleId(): Promise<string | null> {
        const cached = await cacheService.get<string>(SUPER_ADMIN_ID_CACHE_KEY);
        if(cached) {
            return cached;
        }

        const checkSuperAdmin = await this.prismaClient.user.findFirst({
            where: {
                systemRole: SystemRoleEnum.SUPER_ADMIN,
                isActive: true
            },
            select: {
                id: true
            }
        });

        const superAdminId = checkSuperAdmin?.id ?? null;
        if(superAdminId) {
            await cacheService.set(SUPER_ADMIN_ID_CACHE_KEY, superAdminId, ROLE_CACHE_TTL_SECONDS);
        }
        return superAdminId;
    }

    async isUserSuperAdmin(userId: string): Promise<boolean> {
        const cacheKey = getSuperAdminCacheKey(userId);
        const cached = await cacheService.get<boolean>(cacheKey);
        if(cached !== null) {
            return cached;
        }

        const isSuperAdmin = await this.prismaClient.user.findFirst({
            where: {
                id: userId,
                systemRole: SystemRoleEnum.SUPER_ADMIN,
                isActive: true
            },
            select: {
                id: true
            }
        });
        
        const result = Boolean(isSuperAdmin);
        await cacheService.set(cacheKey, result, ROLE_CACHE_TTL_SECONDS);
        return result;
    }

    async createUser(data: TCreateUserInput): Promise<TPrismaUser> {
        return this.prismaClient.user.create({
            data: {
                name: data.name.trim(),
                email: data.email.trim().toLowerCase(),
                passwordHash: data.passwordHash,
                ...(data.systemRole ? { systemRole: data.systemRole } : {}),
                ...(typeof data.isActive === 'boolean' ? { isActive: data.isActive } : {})
            },
            select: {
                id: true,
                name: true,
                email: true,
                systemRole: true,
                isActive: true,
                createdAt: true,
                updatedAt: true
            }
        });
    }

    async createUsersBatch(users: TCreateUserInput[]): Promise<number> {
        if(users.length === 0) {
            return 0;
        }

        const result = await this.prismaClient.user.createMany({
            data: users.map((user) => ({
                name: user.name.trim(),
                email: user.email.trim().toLowerCase(),
                passwordHash: user.passwordHash,
                ...(user.systemRole ? { systemRole: user.systemRole } : {}),
                ...(typeof user.isActive === 'boolean' ? { isActive: user.isActive } : {})
            })),
            skipDuplicates: true
        });

        return result.count;
    }

    async getUserById(userId: string): Promise<TPrismaUser | null> {
        return this.prismaClient.user.findUnique({
            where: {
                id: userId
            },
            select: {
                id: true,
                name: true,
                email: true,
                systemRole: true,
                isActive: true,
                createdAt: true,
                updatedAt: true
            }
        });
    }

    async getUserByEmail(email: string): Promise<TPrismaUser | null> {
        return this.prismaClient.user.findUnique({
            where: {
                email: email.trim().toLowerCase()
            },
            select: {
                id: true,
                name: true,
                email: true,
                systemRole: true,
                isActive: true,
                createdAt: true,
                updatedAt: true
            }
        });
    }

    async updateUserActiveStatus(userId: string, isActive: boolean): Promise<TPrismaUser | null> {
        const existing = await this.prismaClient.user.findUnique({
            where: {
                id: userId
            },
            select: {
                id: true
            }
        });
        if(!existing) {
            return null;
        }

        return this.prismaClient.user.update({
            where: {
                id: userId
            },
            data: {
                isActive
            },
            select: {
                id: true,
                name: true,
                email: true,
                systemRole: true,
                isActive: true,
                createdAt: true,
                updatedAt: true
            }
        });
    }

    async getUserWithPasswordByEmail(email: string): Promise<TAuthUserWithPassword | null> {
        return this.prismaClient.user.findUnique({
            where: {
                email: email.trim().toLowerCase()
            },
            select: {
                id: true,
                name: true,
                email: true,
                passwordHash: true,
                systemRole: true,
                isActive: true,
                createdAt: true,
                updatedAt: true
            }
        });
    }

    async createRefreshToken(data: TCreateRefreshTokenInput): Promise<string> {
        const created = await this.prismaClient.refreshToken.create({
            data: {
                userId: data.userId,
                tokenHash: data.tokenHash,
                expiresAt: data.expiresAt
            },
            select: {
                id: true
            }
        });

        return created.id;
    }

    async revokeRefreshToken(userId: string, sessionId: string): Promise<boolean> {
        const result = await this.prismaClient.refreshToken.updateMany({
            where: {
                id: sessionId,
                userId,
                revokedAt: null
            },
            data: {
                revokedAt: new Date()
            }
        });

        return result.count > 0;
    }

    async rotateRefreshToken(
        email: string,
        oldTokenHash: string,
        newTokenHash: string,
        newExpiresAt: Date
    ): Promise<TRotateRefreshSession | null> {
        return this.prismaClient.$transaction(async (tx) => {
            const existing = await tx.refreshToken.findFirst({
                where: {
                    tokenHash: oldTokenHash,
                    revokedAt: null,
                    expiresAt: {
                        gt: new Date()
                    },
                    user: {
                        email: email.trim().toLowerCase(),
                        isActive: true
                    }
                },
                select: {
                    id: true,
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            systemRole: true,
                            isActive: true,
                            createdAt: true,
                            updatedAt: true
                        }
                    }
                }
            });

            if(!existing) {
                return null;
            }

            const revokeResult = await tx.refreshToken.updateMany({
                where: {
                    id: existing.id,
                    revokedAt: null
                },
                data: {
                    revokedAt: new Date()
                }
            });

            if(revokeResult.count === 0) {
                return null;
            }

            const newEntry = await tx.refreshToken.create({
                data: {
                    userId: existing.user.id,
                    tokenHash: newTokenHash,
                    expiresAt: newExpiresAt
                },
                select: {
                    id: true
                }
            });

            return {
                previousSessionId: existing.id,
                newSessionId: newEntry.id,
                user: existing.user
            };
        });
    }

    async getActiveUserAndSession(userId: string, sessionId: string): Promise<TPrismaUser | null> {
        const record = await this.prismaClient.refreshToken.findFirst({
            where: {
                id: sessionId,
                userId,
                revokedAt: null,
                expiresAt: {
                    gt: new Date()
                },
                user: {
                    isActive: true
                }
            },
            select: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        systemRole: true,
                        isActive: true,
                        createdAt: true,
                        updatedAt: true
                    }
                }
            }
        });

        return record?.user ?? null;
    }

    async getUserOrgMembership(userId: string, orgId: number): Promise<TCachedOrgMembership> {
        const cacheKey = getOrgMemberCacheKey(userId, orgId);
        const cached = await cacheService.get<TCachedOrgMembership>(cacheKey);
        if(cached) {
            return cached;
        }

        const membership = await this.prismaClient.orgMember.findUnique({
            where: {
                // eslint-disable-next-line camelcase
                userId_orgId: { userId, orgId }
            },
            select: {
                role: true,
                org: {
                    select: { isSuspended: true }
                },
                user: {
                    select: { isActive: true }
                }
            }
        });

        const result: TCachedOrgMembership = membership
            ? {
                  isMember: true,
                  role: membership.role,
                  isSuspended: membership.org.isSuspended,
                  isUserActive: membership.user.isActive
              }
            : { isMember: false };

        await cacheService.set(cacheKey, result, ROLE_CACHE_TTL_SECONDS);
        return result;
    }

    async getOrgIdByServiceId(serviceId: number): Promise<number | null> {
        const cacheKey = getServiceOrgCacheKey(serviceId);
        const cached = await cacheService.get<number>(cacheKey);
        if(cached !== null) {
            return cached;
        }

        const service = await this.prismaClient.service.findUnique({
            where: { id: serviceId },
            select: { orgId: true }
        });
        const orgId = service?.orgId ?? null;
        if(orgId !== null) {
            await cacheService.set(cacheKey, orgId, ROLE_CACHE_TTL_SECONDS);
        }
        return orgId;
    }

    async getOrgIdByIncidentId(incidentId: number): Promise<number | null> {
        const cacheKey = getIncidentOrgCacheKey(incidentId);
        const cached = await cacheService.get<number>(cacheKey);
        if(cached !== null) {
            return cached;
        }

        const incident = await this.prismaClient.incident.findUnique({
            where: { id: incidentId },
            select: { orgId: true }
        });
        const orgId = incident?.orgId ?? null;
        if(orgId !== null) {
            await cacheService.set(cacheKey, orgId, ROLE_CACHE_TTL_SECONDS);
        }
        return orgId;
    }

    async getOrgIdByScheduleId(scheduleId: number): Promise<number | null> {
        const cacheKey = getScheduleOrgCacheKey(scheduleId);
        const cached = await cacheService.get<number>(cacheKey);
        if(cached !== null) {
            return cached;
        }

        const schedule = await this.prismaClient.onCallSchedule.findUnique({
            where: { id: scheduleId },
            select: {
                service: {
                    select: { orgId: true }
                }
            }
        });
        const orgId = schedule?.service?.orgId ?? null;
        if(orgId !== null) {
            await cacheService.set(cacheKey, orgId, ROLE_CACHE_TTL_SECONDS);
        }
        return orgId;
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

    async listOrganisationsForUser(userId: string, skip: number, limit: number): Promise<TPaginatedResult<TOrgWithMemberRole>> {
        const [memberships, total] = await Promise.all([
            this.prismaClient.orgMember.findMany({
                where: {
                    userId
                },
                orderBy: {
                    orgId: 'asc'
                },
                skip,
                take: limit,
                select: {
                    role: true,
                    org: true
                }
            }),
            this.prismaClient.orgMember.count({
                where: {
                    userId
                }
            })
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
            where: {
                id: orgId
            }
        });
    }

    async getOrganisationBySlug(slug: string): Promise<TPrismaOrganisation | null> {
        return this.prismaClient.organisation.findUnique({
            where: {
                slug
            }
        });
    }

    async listOrgMembers(orgId: number, skip: number, limit: number): Promise<TPaginatedResult<TOrgMemberWithUser>> {
        const [items, total] = await Promise.all([
            this.prismaClient.orgMember.findMany({
                where: {
                    orgId
                },
                orderBy: { id: 'asc' },
                skip,
                take: limit,
                select: {
                    id: true,
                    userId : true,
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
                }
            }),
            this.prismaClient.orgMember.count({
                where: {
                    orgId
                }
            })
        ]);

        return { items, total };
    }

    async getOrgMember(orgId: number, userId: string): Promise<TOrgMemberWithUser | null> {
        return this.prismaClient.orgMember.findUnique({
            where: {
                // eslint-disable-next-line camelcase
                userId_orgId: { userId, orgId }
            },
            select: {
                id: true,
                userId : true,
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
            }
        });
    }

    async addOrgMember(orgId: number, userId: string, role: OrgRole): Promise<TOrgMemberWithUser> {
        return this.prismaClient.orgMember.create({
            data: { orgId, userId, role },
            select: {
                id: true,
                userId : true,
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
            }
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
            select: {
                id: true,
                userId : true,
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
            }
        });
    }

    async removeOrgMember(orgId: number, userId: string): Promise<boolean> {
        const result = await this.prismaClient.orgMember.deleteMany({
            where: {
                orgId,
                userId
            }
        });
        return result.count > 0;
    }

    async countMonthlyOrgIncidents(orgId: number, since: Date): Promise<number> {
        return this.prismaClient.incident.count({
            where: {
                orgId,
                triggeredAt: {
                    gte: since
                }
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
            orderBy: {
                triggeredAt: 'desc'
            }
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

    async createService(data: TCreateServiceInput): Promise<TPrismaService> {
        return this.prismaClient.service.create({
            data: {
                orgId: data.orgId,
                name: data.name,
                slug: data.slug,
                ...(data.tier ? { tier: data.tier } : {}),
                ...(typeof data.slaResponseMins === 'number'
                    ? { slaResponseMins: data.slaResponseMins }
                    : {})
            }
        });
    }

    async listServicesByOrg(orgId: number, skip: number, limit: number): Promise<TPaginatedResult<TPrismaService>> {
        const [items, total] = await Promise.all([
            this.prismaClient.service.findMany({
                where: {
                    orgId
                },
                orderBy: {
                    id: 'asc'
                },
                skip,
                take: limit
            }),
            this.prismaClient.service.count({
                where: {
                    orgId
                }
            })
        ]);

        return { items, total };
    }

    async getServiceById(serviceId: number): Promise<TPrismaService | null> {
        return this.prismaClient.service.findUnique({
            where: {
                id: serviceId
            }
        });
    }

    async getServiceByOrgAndSlug(orgId: number, slug: string): Promise<TPrismaService | null> {
        return this.prismaClient.service.findUnique({
            where: {
                // eslint-disable-next-line camelcase
                orgId_slug: { orgId, slug }
            }
        });
    }

    async updateService(serviceId: number, data: TUpdateServiceInput): Promise<TPrismaService | null> {
        const existing = await this.getServiceById(serviceId);
        if(!existing) {
            return null;
        }

        return this.prismaClient.service.update({
            where: {
                id: serviceId
            },
            data
        });
    }

    async deleteService(serviceId: number): Promise<boolean> {
        const existing = await this.getServiceById(serviceId);
        if(!existing) {
            return false;
        }

        await this.prismaClient.service.delete({
            where: {
                id: serviceId
            }
        });
        return true;
    }

    async createSchedule(data: TCreateScheduleInput): Promise<TPrismaOnCallSchedule> {
        return this.prismaClient.onCallSchedule.create({
            data: {
                serviceId: data.serviceId,
                userId: data.userId,
                ...(typeof data.priorityLevel === 'number'
                    ? { priorityLevel: data.priorityLevel }
                    : {}),
                shiftStart: data.shiftStart,
                shiftEnd: data.shiftEnd
            },
            select: {
                id: true,
                serviceId: true,
                userId: true,
                priorityLevel: true,
                shiftStart: true,
                shiftEnd: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        isActive: true
                    }
                }
            }
        });
    }

    async listSchedulesByService(
        serviceId: number,
        skip: number,
        limit: number
    ): Promise<TPaginatedResult<TPrismaOnCallSchedule>> {
        const [items, total] = await Promise.all([
            this.prismaClient.onCallSchedule.findMany({
                where: {
                    serviceId
                },
                orderBy: [{ priorityLevel: 'asc' }, { shiftStart: 'asc' }],
                skip,
                take: limit,
                select: {
                    id: true,
                    serviceId: true,
                    userId: true,
                    priorityLevel: true,
                    shiftStart: true,
                    shiftEnd: true,
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            isActive: true
                        }
                    }
                }
            }),
            this.prismaClient.onCallSchedule.count({
                where: {
                    serviceId
                }
            })
        ]);

        return { items, total };
    }

    async getScheduleById(scheduleId: number): Promise<TPrismaOnCallSchedule | null> {
        return this.prismaClient.onCallSchedule.findUnique({
            where: { id: scheduleId },
            select: {
                id: true,
                serviceId: true,
                userId: true,
                priorityLevel: true,
                shiftStart: true,
                shiftEnd: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        isActive: true
                    }
                }
            }
        });
    }

    async updateSchedule(scheduleId: number, data: TUpdateScheduleInput): Promise<TPrismaOnCallSchedule | null> {
        const existing = await this.prismaClient.onCallSchedule.findUnique({
            where: {
                id: scheduleId
            },
            select: {
                id: true
            }
        });
        if(!existing) {
            return null;
        }

        return this.prismaClient.onCallSchedule.update({
            where: {
                id: scheduleId
            },
            data,
            select: {
                id: true,
                serviceId: true,
                userId: true,
                priorityLevel: true,
                shiftStart: true,
                shiftEnd: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        isActive: true
                    }
                }
            }
        });
    }

    async deleteSchedule(scheduleId: number): Promise<boolean> {
        const existing = await this.prismaClient.onCallSchedule.findUnique({
            where: {
                id: scheduleId
            },
            select: {
                id: true
            }
        });
        if(!existing) {
            return false;
        }

        await this.prismaClient.onCallSchedule.delete({
            where: {
                id: scheduleId
            }
        });
        return true;
    }

    async getActiveOnCallSchedules(serviceId: number, at: Date): Promise<TPrismaOnCallSchedule[]> {
        return this.prismaClient.onCallSchedule.findMany({
            where: {
                serviceId,
                shiftStart: {
                    lte: at
                },
                shiftEnd: {
                    gte: at
                },
                user: {
                    isActive: true
                }
            },
            orderBy: [{ priorityLevel: 'asc' }, { shiftStart: 'asc' }],
            select: {
                id: true,
                serviceId: true,
                userId: true,
                priorityLevel: true,
                shiftStart: true,
                shiftEnd: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        isActive: true
                    }
                }
            }
        });
    }
}