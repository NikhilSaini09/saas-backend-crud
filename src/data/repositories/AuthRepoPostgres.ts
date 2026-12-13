import { cacheService } from '../../infra/cache/CacheService.js';
import { TCachedPrismaUser } from '../../infra/cache/types/common.js';
import { SystemRoleEnum } from '../../types/common.js';
import { ROLE_CACHE_TTL_SECONDS, SUPER_ADMIN_ID_CACHE_KEY, USERS_LIST_CACHE_KEY, USERS_LIST_CACHE_TTL_SECONDS } from '../../types/constants.js';
import {
    getIncidentOrgCacheKey,
    getOrgMemberCacheKey,
    getScheduleOrgCacheKey,
    getServiceOrgCacheKey
} from '../../utils/cacheUtil.js';
import {
    TAuthUserWithPassword,
    TCachedOrgMembership,
    TCreateRefreshTokenInput,
    TCreateUserInput,
    TPrismaUser,
    TRotateRefreshSession
} from '../data.types.js';
import { PrismaClient } from '../models/prisma/generated/prisma-client-auth/index.js';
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
        const cacheKey = `auth:is_super_admin:${userId}`;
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

    async listUsers(): Promise<TPrismaUser[]> {
        const cachedUsers = await cacheService.get<TCachedPrismaUser[]>(USERS_LIST_CACHE_KEY);
        if(cachedUsers) {
            return cachedUsers.map((user) => ({
                ...user,
                createdAt: new Date(user.createdAt),
                updatedAt: new Date(user.updatedAt)
            }));
        }

        const allUsers = await this.prismaClient.user.findMany({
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

        await cacheService.set(USERS_LIST_CACHE_KEY, allUsers, USERS_LIST_CACHE_TTL_SECONDS);
        return allUsers;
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

    async createUser(data: TCreateUserInput): Promise<TPrismaUser> {
        return this.prismaClient.user.create({
            data: {
                name: data.name.trim(),
                email: data.email.trim().toLowerCase(),
                passwordHash: data.passwordHash,
                ...(data.systemRole ? { systemRole: data.systemRole } : {})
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

    async getUserById(userId: string): Promise<TPrismaUser | null> {
        return this.prismaClient.user.findUnique({
            where: { id: userId },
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
            where: { email: email.trim().toLowerCase() },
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
            where: { id: userId },
            select: { id: true }
        });
        if(!existing) {
            return null;
        }

        return this.prismaClient.user.update({
            where: { id: userId },
            data: { isActive },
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
}