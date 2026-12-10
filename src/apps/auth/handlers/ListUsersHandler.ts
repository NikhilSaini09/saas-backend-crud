import { FastifyRequest, FastifyReply } from 'fastify';
import { constants as httpConstants } from 'http2';
import { appLogger } from '../../../logger.js';
import { unexpectedInternalServerErrorResponse } from '../../../middleware/commonResponses.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';

const listUserLogger = appLogger.child({
    logPrefix: 'listUsers'
});

export const listUsers = async (_: FastifyRequest, reply: FastifyReply) => {
    try {
        const authRepo = AuthRepoProvider.getAuthRepo();
        const allUsers = await authRepo.listUsers();

        return reply.status(httpConstants.HTTP_STATUS_OK).send(allUsers);
    } catch(error) {
        listUserLogger.error(error, 'Unexpected error occured in listUsersHandler');
        return reply
            .status(httpConstants.HTTP_STATUS_INTERNAL_SERVER_ERROR)
            .send(unexpectedInternalServerErrorResponse);
    }
};