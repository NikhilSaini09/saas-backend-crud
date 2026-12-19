import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { TOrgMemberParam } from '../../admin/admin.types.js';
import { ErrorCodeEnum, OrgRoleEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeOrgMember } from '../helpers/orgSerializerHelper.js';
import { TOrgMemberResponse, TUpdateOrgMemberBody } from '../org.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { OrgRole } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';
import { AdminRepoProvider } from '../../../data/factories/AdminRepoProvider.js';
import { invalidateOrgMemberCache } from '../../../utils/cache.js';
import { isOwnerOrSuperAdminActor } from '../../../helpers/rbacHelper.js';

export const updateOrgMemberHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId, userId } = request.params as TOrgMemberParam;
        const { role } = request.body as TUpdateOrgMemberBody;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existing = await authRepo.getOrgMember(orgId, userId);
        if(!existing) {
            throw new AppError('Organisation member not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        if((existing.role === OrgRole.OWNER || role === OrgRoleEnum.OWNER) && !isOwnerOrSuperAdminActor(request)) {
            throw new AppError(
                'Only an organisation OWNER or SUPER_ADMIN can assign or modify OWNER memberships',
                httpConstants.HTTP_STATUS_FORBIDDEN,
                ErrorCodeEnum.ACCESS_DENIED
            );
        }

        if(existing.role === OrgRole.OWNER && role !== OrgRoleEnum.OWNER) {
            const adminRepo = AdminRepoProvider.getAdminRepo();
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

        const response: TOrgMemberResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                member: serializeOrgMember(member)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateOrgMemberHandler');
    }
};