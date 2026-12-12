import { cacheService } from '../../infra/cache/CacheService.js';
import { TCachedPrismaUser } from '../../infra/cache/types/common.js';
import { SystemRoleEnum } from '../../types/common.js';
import { ROLE_CACHE_TTL_SECONDS, SUPER_ADMIN_ID_CACHE_KEY, USERS_LIST_CACHE_KEY, USERS_LIST_CACHE_TTL_SECONDS } from '../../types/constants.js';
import { TAuthUserWithPassword, TCreateRefreshTokenInput, TPrismaUser, TRotateRefreshSession } from '../data.types.js';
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
        return !!isSuperAdmin;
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
                email: email.trim().toLocaleLowerCase()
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

    async verifyEmailAndTokenHash(email: string, tokenHash: string): Promise<boolean> {
        const uId = await this.prismaClient.user.findFirst({
            where: {
                email
            },
            select: {
                id: true
            }
        });
        if(!uId) {
            return false;
        }

        const user = await this.prismaClient.refreshToken.findFirst({
            where: {
                userId: uId.id,
                tokenHash
            },
            select: {
                id: true
            }
        });
        return !!user;
    }

    async rotateRefreshToken(oldTokenHash: string, newTokenHash: string, newExpiresAt: Date): Promise<TRotateRefreshSession | null> {
        return this.prismaClient.$transaction(async (tx) => {
            const existing = await tx.refreshToken.findFirst({
                where: {
                    tokenHash: oldTokenHash,
                    revokedAt: null,
                    expiresAt: {
                        gt: new Date()
                    },
                    user: {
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
}