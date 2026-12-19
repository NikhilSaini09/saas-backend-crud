import { OrgRole } from '../../models/prisma/generated/prisma-client-auth/index.js';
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
} from '../../data.types.js';

export interface IAuthRepo {
    getSuperAdminClientRoleId(): Promise<string | null>;
    isUserSuperAdmin(userId: string): Promise<boolean>;
    createUser(data: TCreateUserInput): Promise<TPrismaUser>;
    createUsersBatch(users: TCreateUserInput[]): Promise<number>;
    getUserById(userId: string): Promise<TPrismaUser | null>;
    getUserByEmail(email: string): Promise<TPrismaUser | null>;
    updateUserActiveStatus(userId: string, isActive: boolean): Promise<TPrismaUser | null>;
    getUserWithPasswordByEmail(email: string): Promise<TAuthUserWithPassword | null>;
    createRefreshToken(data: TCreateRefreshTokenInput): Promise<string>;
    revokeRefreshToken(userId: string, sessionId: string): Promise<boolean>;
    rotateRefreshToken(
        email: string,
        oldTokenHash: string,
        newTokenHash: string,
        newExpiresAt: Date
    ): Promise<TRotateRefreshSession | null>;
    getActiveUserAndSession(userId: string, sessionId: string): Promise<TPrismaUser | null>;
    getUserOrgMembership(userId: string, orgId: number): Promise<TCachedOrgMembership>;
    getOrgIdByServiceId(serviceId: number): Promise<number | null>;
    getOrgIdByIncidentId(incidentId: number): Promise<number | null>;
    getOrgIdByScheduleId(scheduleId: number): Promise<number | null>;

    createOrganisationWithOwner(data: TCreateOrganisationInput): Promise<TPrismaOrganisation>;
    listOrganisationsForUser(userId: string, skip: number, limit: number): Promise<TPaginatedResult<TOrgWithMemberRole>>;
    getOrganisationById(orgId: number): Promise<TPrismaOrganisation | null>;
    getOrganisationBySlug(slug: string): Promise<TPrismaOrganisation | null>;
    listOrgMembers(orgId: number, skip: number, limit: number): Promise<TPaginatedResult<TOrgMemberWithUser>>;
    getOrgMember(orgId: number, userId: string): Promise<TOrgMemberWithUser | null>;
    addOrgMember(orgId: number, userId: string, role: OrgRole): Promise<TOrgMemberWithUser>;
    updateOrgMemberRole(orgId: number, userId: string, role: OrgRole): Promise<TOrgMemberWithUser | null>;
    removeOrgMember(orgId: number, userId: string): Promise<boolean>;

    countMonthlyOrgIncidents(orgId: number, since: Date): Promise<number>;
    findOpenIncidentByFingerprint(serviceId: number, fingerprint: string): Promise<TPrismaIncident | null>;
    findPrimaryOnCallUserId(serviceId: number, at: Date): Promise<string | null>;
    createIncident(data: TCreateIncidentInput): Promise<TPrismaIncident>;
    listIncidents(filters: TListIncidentsFilter): Promise<TPaginatedResult<TPrismaIncident>>;
    getIncidentById(incidentId: number): Promise<TPrismaIncident | null>;
    updateIncident(incidentId: number, data: TUpdateIncidentInput): Promise<TPrismaIncident | null>;
    deleteIncident(incidentId: number): Promise<boolean>;

    createService(data: TCreateServiceInput): Promise<TPrismaService>;
    listServicesByOrg(orgId: number, skip: number, limit: number): Promise<TPaginatedResult<TPrismaService>>;
    getServiceById(serviceId: number): Promise<TPrismaService | null>;
    getServiceByOrgAndSlug(orgId: number, slug: string): Promise<TPrismaService | null>;
    updateService(serviceId: number, data: TUpdateServiceInput): Promise<TPrismaService | null>;
    deleteService(serviceId: number): Promise<boolean>;
    createSchedule(data: TCreateScheduleInput): Promise<TPrismaOnCallSchedule>;
    listSchedulesByService(
        serviceId: number,
        skip: number,
        limit: number
    ): Promise<TPaginatedResult<TPrismaOnCallSchedule>>;
    getScheduleById(scheduleId: number): Promise<TPrismaOnCallSchedule | null>;
    updateSchedule(scheduleId: number, data: TUpdateScheduleInput): Promise<TPrismaOnCallSchedule | null>;
    deleteSchedule(scheduleId: number): Promise<boolean>;
    getActiveOnCallSchedules(serviceId: number, at: Date): Promise<TPrismaOnCallSchedule[]>;
}