import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, OrgRoleEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import {
    TAdminMemberResponse,
    TAdminUpdateMemberRoleBody,
    TOrgMemberParam
} from '../admin.types.js';
import { serializeAdminMember } from '../helpers/adminSerializerHelper.js';
import { OrgRole } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';
import { invalidateOrgMemberCache } from '../../../utils/cache.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { AdminRepoProvider } from '../../../data/factories/AdminRepoProvider.js';

export const adminUpdateMemberRoleHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId, userId } = request.params as TOrgMemberParam;
        const { role } = request.body as TAdminUpdateMemberRoleBody;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existing = await authRepo.getOrgMember(orgId, userId);
        if(!existing) {
            throw new AppError('Organisation member not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const adminRepo = AdminRepoProvider.getAdminRepo();
        if(existing.role === OrgRole.OWNER && role !== OrgRoleEnum.OWNER) {
            const ownerCount = await adminRepo.countOrgOwners(orgId);
            if(ownerCount <= 1) {
                throw new AppError(
                    'Organisation must retain at least one OWNER',
                    httpConstants.HTTP_STATUS_BAD_REQUEST,
                    ErrorCodeEnum.BAD_REQUEST
                );
            }
        }

        const member = await authRepo.updateOrgMemberRole(orgId, userId, role as OrgRole);
        if(!member) {
            throw new AppError('Organisation member not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await invalidateOrgMemberCache(userId, orgId);

        const response: TAdminMemberResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                member: serializeAdminMember(member)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'adminUpdateMemberRoleHandler');
    }
};