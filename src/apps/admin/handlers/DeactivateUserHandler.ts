import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { toSafeUser } from '../../auth/helpers/tokenHelper.js';
import { ErrorCodeEnum, StatusEnum, SystemRoleEnum } from '../../../types/common.js';
import { handleRouteError, AppError } from '../../../utils/common.js';
import {
    TAdminUserActionResponse,
    TDeactivateUserBody,
    TUserIdParam
} from '../admin.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { invalidateUserCaches } from '../../../utils/cache.js';
import { cacheService } from '../../../infra/cache/CacheService.js';
import { RBAC_ORG_MEMBER_PREFIX } from '../../../types/constants.js';

export const deactivateUserHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { userId } = request.params as TUserIdParam;
        const body = (request.body || {}) as TDeactivateUserBody;
        const nextActiveState = typeof body.isActive === 'boolean' ? body.isActive : false;

        if(!nextActiveState && userId === request.curUser!.id) {
            throw new AppError(
                'Cannot deactivate your own super admin account',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        const target = await authRepo.getUserById(userId);
        if(!target) {
            throw new AppError('User not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.USER_NOT_FOUND);
        }

        if(!nextActiveState && target.systemRole === SystemRoleEnum.SUPER_ADMIN) {
            throw new AppError(
                'Cannot deactivate a super admin user',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }

        const updated = await authRepo.updateUserActiveStatus(userId, nextActiveState);
        if(!updated) {
            throw new AppError('User not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.USER_NOT_FOUND);
        }

        await Promise.all([
            invalidateUserCaches(userId),
            cacheService.deleteByPrefix(RBAC_ORG_MEMBER_PREFIX)
        ]);

        const response: TAdminUserActionResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                user: toSafeUser(updated)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'deactivateUserHandler');
    }
};