import { OrgRole, SystemRole } from './models/prisma/generated/prisma-client-auth/index.js';

export enum RequestHeadersEnum {
    USER_AGENT = 'user-agent',
    HOST = 'host'
}

export type TOrgMember = {
    userId: string;
    orgId: number;
    role: OrgRole;
};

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

export type TIncidentReportSummary = {
    orgId: number | null;
    totalIncidents: number;
    byStatus: Record<string, number>;
    bySeverity: Record<string, number>;
};

export type TRotateRefreshSession = {
    previousSessionId: string;
    newSessionId: string;
    user: TPrismaUser;
};

export type TCachedOrgMembership =
    | { isMember: false }
    | { isMember: true; role: OrgRole; isSuspended: boolean; isUserActive: boolean };