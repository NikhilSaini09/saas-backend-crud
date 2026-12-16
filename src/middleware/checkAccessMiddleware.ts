import { FastifyRequest, FastifyReply } from 'fastify';
import { AccessLevelEnum, ErrorCodeEnum, ResourceEnum, SystemRoleEnum, TErrorResult, TUser } from '../types/common.js';
import { constants as httpConstants } from 'http2';
import { createErrorResponse, unexpectedInternalServerErrorResponse, userMissingErrorResponse } from './commonResponses.js';
import { AuthRepoProvider } from '../data/factories/AuthRepoProvider.js';
import {
    evaluateOrgResourceAccess,
    extractResourceFromPath,
    isAnyOrgRoleAllowed,
    isOrgCreateAction,
    resolveOrgIdFromRequest,
    VALID_RESOURCES
} from '../helpers/rbacHelper.js';
import { appLogger } from '../logger.js';

export const checkAccessMiddleware = (requiredAccess: AccessLevelEnum, resource?: ResourceEnum) => {
    return async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const user: TUser = request.curUser as TUser;
            if(!user) {
                appLogger.debug('User not authenticated - thus failed checkAccessMiddleware');
                return reply.status(httpConstants.HTTP_STATUS_FORBIDDEN).send(userMissingErrorResponse);
            }

            const authRepo = AuthRepoProvider.getAuthRepo();
            if(user.systemRole === SystemRoleEnum.SUPER_ADMIN) {
                const isSuperAdmin = await authRepo.isUserSuperAdmin(user.id);
                if(isSuperAdmin) {
                    const resolvedOrgId = await resolveOrgIdFromRequest(request, authRepo);
                    if(resolvedOrgId !== null) {
                        request.orgId = resolvedOrgId;
                    }
                    return;
                }
            }

            const requiredResource = resource || extractResourceFromPath(request.routeOptions?.url);
            if(!requiredResource || !VALID_RESOURCES.has(requiredResource)) {
                const errorResponse: TErrorResult = createErrorResponse('Resource undefined', ErrorCodeEnum.ACCESS_DENIED);
                return reply.status(httpConstants.HTTP_STATUS_FORBIDDEN).send(errorResponse);
            }

            if(isOrgCreateAction(requiredResource, requiredAccess)) {
                if(!user.isActive) {
                    const errorResponse: TErrorResult = createErrorResponse('Access denied for this resource', ErrorCodeEnum.ACCESS_DENIED);
                    return reply.status(httpConstants.HTTP_STATUS_FORBIDDEN).send(errorResponse);
                }
                return;
            }

            if(!isAnyOrgRoleAllowed(requiredResource, requiredAccess)) {
                const errorResponse: TErrorResult = createErrorResponse('Access denied for this resource', ErrorCodeEnum.ACCESS_DENIED);
                return reply.status(httpConstants.HTTP_STATUS_FORBIDDEN).send(errorResponse);
            }

            const resolvedOrgId = await resolveOrgIdFromRequest(request, authRepo);
            const { isAllowed, orgRole } = await evaluateOrgResourceAccess(
                user,
                requiredResource,
                requiredAccess,
                resolvedOrgId,
                authRepo
            );

            if(!isAllowed) {
                const errorResponse: TErrorResult = createErrorResponse('Access denied for this resource', ErrorCodeEnum.ACCESS_DENIED);
                return reply.status(httpConstants.HTTP_STATUS_FORBIDDEN).send(errorResponse);
            }

            if(resolvedOrgId !== null) {
                request.orgId = resolvedOrgId;
                request.orgRole = orgRole;
            }
        } catch(error) {
            request.log.error(error, 'Unexpected error in checkAccessMiddleware');
            return reply.status(httpConstants.HTTP_STATUS_INTERNAL_SERVER_ERROR).send(unexpectedInternalServerErrorResponse);
        }
    };
};