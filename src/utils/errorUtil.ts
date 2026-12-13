import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { appLogger } from '../logger.js';
import { createErrorResponse, unexpectedInternalServerErrorResponse } from '../middleware/commonResponses.js';
import { ErrorCodeEnum, TErrorResult } from '../types/common.js';

export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: ErrorCodeEnum;

    constructor(
        message: string,
        statusCode: number = httpConstants.HTTP_STATUS_BAD_REQUEST,
        code: ErrorCodeEnum = ErrorCodeEnum.BAD_REQUEST
    ) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.code = code;
    }
}

export const handleRouteError = (
    error: unknown,
    request: FastifyRequest,
    reply: FastifyReply,
    context: string
) => {
    if(error instanceof AppError) {
        const errorResponse: TErrorResult = createErrorResponse(error.message, error.code);
        return reply.status(error.statusCode).send(errorResponse);
    }

    if(error && typeof error === 'object' && 'code' in error) {
        const prismaCode = (error as { code?: unknown }).code;
        if(prismaCode === 'P2002') {
            const errorResponse: TErrorResult = createErrorResponse('Resource already exists', ErrorCodeEnum.CONFLICT);
            return reply.status(httpConstants.HTTP_STATUS_CONFLICT).send(errorResponse);
        }
        if(prismaCode === 'P2003') {
            const errorResponse: TErrorResult = createErrorResponse('Referenced resource does not exist', ErrorCodeEnum.BAD_REQUEST);
            return reply.status(httpConstants.HTTP_STATUS_BAD_REQUEST).send(errorResponse);
        }
        if(prismaCode === 'P2025') {
            const errorResponse: TErrorResult = createErrorResponse('Resource not found', ErrorCodeEnum.NOT_FOUND);
            return reply.status(httpConstants.HTTP_STATUS_NOT_FOUND).send(errorResponse);
        }
    }

    appLogger.error({ error, reqId: request.id, context }, `Unexpected error in ${context}.`);
    return reply.status(httpConstants.HTTP_STATUS_INTERNAL_SERVER_ERROR).send(unexpectedInternalServerErrorResponse);
};
