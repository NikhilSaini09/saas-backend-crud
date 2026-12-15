import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { TListUsersResponse } from '../admin.types.js';
import { handleRouteError } from '../../../utils/common.js';
import { AdminRepoProvider } from '../../../data/factories/AdminRepoProvider.js';

export const listUsers = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const adminRepo = AdminRepoProvider.getAdminRepo();
        const allUsers = await adminRepo.listAllUsers();
        const users: TListUsersResponse = allUsers.map((user) => ({
            ...user,
            createdAt: user.createdAt.toISOString(),
            updatedAt: user.updatedAt.toISOString()
        }));

        return reply.status(httpConstants.HTTP_STATUS_OK).send(users);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listUsersHandler');
    }
};