import { OrgRole } from '../../models/prisma/generated/prisma-client-auth/index.js';
import {
    TCreateOrganisationInput,
    TOrgMemberWithUser,
    TOrgWithMemberRole,
    TPaginatedResult,
    TPrismaOrganisation,
    TUpdateOrganisationInput
} from '../../data.types.js';

export interface IOrgRepo {
    createOrganisationWithOwner(data: TCreateOrganisationInput): Promise<TPrismaOrganisation>;
    listAllOrganisations(skip: number, limit: number): Promise<TPaginatedResult<TOrgWithMemberRole>>;
    listOrganisationsForUser(
        userId: string,
        skip: number,
        limit: number
    ): Promise<TPaginatedResult<TOrgWithMemberRole>>;
    getOrganisationById(orgId: number): Promise<TPrismaOrganisation | null>;
    getOrganisationBySlug(slug: string): Promise<TPrismaOrganisation | null>;
    updateOrganisation(orgId: number, data: TUpdateOrganisationInput): Promise<TPrismaOrganisation | null>;
    deleteOrganisation(orgId: number): Promise<boolean>;
    listOrgMembers(orgId: number, skip: number, limit: number): Promise<TPaginatedResult<TOrgMemberWithUser>>;
    getOrgMember(orgId: number, userId: string): Promise<TOrgMemberWithUser | null>;
    addOrgMember(orgId: number, userId: string, role: OrgRole): Promise<TOrgMemberWithUser>;
    updateOrgMemberRole(orgId: number, userId: string, role: OrgRole): Promise<TOrgMemberWithUser | null>;
    removeOrgMember(orgId: number, userId: string): Promise<boolean>;
    countOrgOwners(orgId: number): Promise<number>;
}
