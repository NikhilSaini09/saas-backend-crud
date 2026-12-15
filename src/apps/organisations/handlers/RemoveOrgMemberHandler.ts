import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { TOrgMemberParam } from '../../admin/admin.types.js';
import { ErrorCodeEnum, StatusEnum, TSuccessMessageResult } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { OrgRole } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';
import { AdminRepoProvider } from '../../../data/factories/AdminRepoProvider.js';
import { invalidateOrgMemberCache } from '../../../utils/cache.js';

export const removeOrgMemberHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId, userId } = request.params as TOrgMemberParam;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existing = await authRepo.getOrgMember(orgId, userId);
        if(!existing) {
            throw new AppError('Organisation member not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        if(existing.role === OrgRole.OWNER) {
            const adminRepo = AdminRepoProvider.getAdminRepo();
            const ownerCount = await adminRepo.countOrgOwners(orgId);
            if(ownerCount <= 1) {
                throw new AppError(
                    'Cannot remove the last OWNER of an organisation',
                    httpConstants.HTTP_STATUS_BAD_REQUEST,
                    ErrorCodeEnum.BAD_REQUEST
                );
            }
        }

        await authRepo.removeOrgMember(orgId, userId);
        await invalidateOrgMemberCache(userId, orgId);

        const response: TSuccessMessageResult = {
            status: StatusEnum.SUCCESS,
            result: {
                message: 'Member removed from organisation'
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'removeOrgMemberHandler');
    }
};