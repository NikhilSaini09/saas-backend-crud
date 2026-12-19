import { SystemRoleEnum } from '../../../types/common.js';
import {
    TIncidentReportSummary,
    TOrgWithMemberRole,
    TPaginatedResult,
    TPrismaOrganisation,
    TPrismaUser,
    TUpdateOrganisationInput
} from '../../data.types.js';

export interface IAdminRepo {
    listAllUsers(skip: number, limit: number, search?: string, role?: SystemRoleEnum, status?: string): Promise<TPaginatedResult<TPrismaUser>>;
    listAllOrganisations(skip: number, limit: number): Promise<TPaginatedResult<TOrgWithMemberRole>>;
    countOrgOwners(orgId: number): Promise<number>;
    updateOrganisation(orgId: number, data: TUpdateOrganisationInput): Promise<TPrismaOrganisation | null>;
    deleteOrganisation(orgId: number): Promise<boolean>;
    getIncidentSummaryReport(orgId? : number): Promise<TIncidentReportSummary>;
}