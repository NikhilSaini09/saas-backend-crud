import { FastifyRequest, FastifyReply } from 'fastify';
import { constants as httpConstants } from 'http2';
import { createErrorResponse, unauthorizedErrorResponse, unexpectedInternalServerErrorResponse } from './commonResponses.js';
import { AuthRepoProvider } from '../data/factories/AuthRepoProvider.js';
import { ErrorCodeEnum } from '../types/common.js';

export async function checkSuperAdminMiddleware(request: FastifyRequest, reply: FastifyReply) {
    try {
        if(!request.curUser) {
            return reply.status(httpConstants.HTTP_STATUS_UNAUTHORIZED).send(unauthorizedErrorResponse);
        }

        const authRepo = AuthRepoProvider.getAuthRepo();
        const superAdminClientRoleId = await authRepo.getSuperAdminClientRoleId();
        if(!superAdminClientRoleId) {
            const errorResponse = createErrorResponse('super admin doesnt exists', ErrorCodeEnum.SUPER_ADMIN_NOT_FOUND);
            return reply.status(httpConstants.HTTP_STATUS_BAD_REQUEST).send(errorResponse);
        }

        const isUserSuperAdmin = await authRepo.isUserSuperAdmin(request.curUser.id);
        if(!isUserSuperAdmin) {
            const errorResponse = createErrorResponse('Only Super Admin can access this route', ErrorCodeEnum.ACCESS_DENIED);
            return reply.status(httpConstants.HTTP_STATUS_FORBIDDEN).send(errorResponse);
        }
    } catch(error) {
        request.log.error(error, 'Unexpected error in checkSuperAdminMiddleware');

        return reply.status(httpConstants.HTTP_STATUS_INTERNAL_SERVER_ERROR).send(unexpectedInternalServerErrorResponse);
    }
};