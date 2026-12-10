import { OrgRole, SystemRole } from './models/prisma/generated/prisma-client-auth/index.js';

export type TOrgMember = {
    userId: string;
    orgId: number;
    role: OrgRole;
}

export type TPrismaUser = {
    id?: string;
    name: string;
    email: string;
    systemRole: SystemRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
};

export type TAuthUserWithPassword = {
    id: string;
    name: string;
    email: string;
    passwordHash: string | null;
    systemRole: SystemRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
};

export type TCreateRefreshTokenInput = {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
};

export enum RequestHeadersEnum {
    USER_AGENT = 'user-agent',
    HOST = 'host'
}