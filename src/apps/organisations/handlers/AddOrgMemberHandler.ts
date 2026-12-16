import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, OrgRoleEnum, StatusEnum, TOrgIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeOrgMember } from '../helpers/orgSerializerHelper.js';
import { TAddOrgMemberBody, TOrgMemberResponse } from '../org.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { OrgRole } from '../../../data/models/prisma/generated/prisma-client-auth/index.js';
import { invalidateOrgMemberCache } from '../../../utils/cache.js';
import { isOwnerOrSuperAdminActor } from '../../../helpers/rbacHelper.js';

export const addOrgMemberHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const { userId, email, role } = request.body as TAddOrgMemberBody;

        if(role === OrgRoleEnum.OWNER && !isOwnerOrSuperAdminActor(request)) {
            throw new AppError(
                'Only an organisation OWNER or SUPER_ADMIN can assign OWNER memberships',
                httpConstants.HTTP_STATUS_FORBIDDEN,
                ErrorCodeEnum.ACCESS_DENIED
            );
        }

        if(!userId && !email) {
            throw new AppError(
                'Either userId or email must be provided',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.INPUT_VALIDATION_FAILED
            );
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        const org = await authRepo.getOrganisationById(orgId);
        if(!org) {
            throw new AppError('Organisation not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const targetUser = userId ? await authRepo.getUserById(userId) : email
            ? await authRepo.getUserByEmail(email) : null;

        if(!targetUser || !targetUser.id) {
            throw new AppError('Target user not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.USER_NOT_FOUND);
        }

        if(!targetUser.isActive) {
            throw new AppError('Cannot add an inactive user to an organisation', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
        }

        const existingMember = await authRepo.getOrgMember(orgId, targetUser.id);
        if(existingMember) {
            throw new AppError('User is already a member of this organisation', httpConstants.HTTP_STATUS_CONFLICT, ErrorCodeEnum.CONFLICT);
        }

        const member = await authRepo.addOrgMember(orgId, targetUser.id, role as OrgRole);
        await invalidateOrgMemberCache(targetUser.id, orgId);

        const response: TOrgMemberResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                member: serializeOrgMember(member)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'addOrgMemberHandler');
    }
};