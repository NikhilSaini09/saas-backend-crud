import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { adminService } from '../../../service/AdminService.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { TListUsersResponse } from '../admin.types.js';

export const listUsers = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const allUsers = await adminService.listUsers();
        const users: TListUsersResponse = allUsers.map((user) => ({
            ...user,
            createdAt: user.createdAt.toISOString(),
            updatedAt: user.updatedAt.toISOString()
        }));

        return reply.status(httpConstants.HTTP_STATUS_OK).send(users);
    } catch(error) {
        return handleRouteError(error, request, reply, 'listUsers');
    }
};