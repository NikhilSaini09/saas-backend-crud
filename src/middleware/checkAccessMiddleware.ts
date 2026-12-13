import { FastifyRequest, FastifyReply } from 'fastify';
import { AccessLevelEnum } from '../types/common.js';
import { constants as httpConstants } from 'http2';
import { unexpectedInternalServerErrorResponse } from './commonResponses.js';

export const checkAccessMiddleware = (requiredAccess: AccessLevelEnum, resource?: string) => {
    return async (request: FastifyRequest, reply: FastifyReply) => {
        try {

        } catch(error) {
            request.log.error(error, 'Unexpected error in checkAccessMiddleware');
            return reply.status(httpConstants.HTTP_STATUS_INTERNAL_SERVER_ERROR).send(unexpectedInternalServerErrorResponse);
        }
    };
};