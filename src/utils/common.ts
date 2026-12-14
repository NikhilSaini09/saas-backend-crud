import { TPaginationMeta, ErrorCodeEnum, TErrorResult } from '../types/common.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../types/constants.js';
import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { appLogger } from '../logger.js';
import { createErrorResponse, unexpectedInternalServerErrorResponse } from '../middleware/commonResponses.js';

export type TNormalizedPagination = {
    page: number;
    limit: number;
    skip: number;
};

export const normalizePagination = (page?: number, limit?: number): TNormalizedPagination => {
    const safePage = typeof page === 'number' && Number.isInteger(page) && page > 0 ? page : 1;
    const rawLimit = typeof limit === 'number' && Number.isInteger(limit) && limit > 0 ? limit : DEFAULT_PAGE_LIMIT;
    const safeLimit = Math.min(rawLimit, MAX_PAGE_LIMIT);

    return {
        page: safePage,
        limit: safeLimit,
        skip: (safePage - 1) * safeLimit
    };
};

export const buildPaginationMeta = (page: number, limit: number, total: number): TPaginationMeta => ({
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit)
});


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


const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export const slugify = (input: string): string => {
    return input
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

export const isValidObjectId = (id: string): boolean => {
    return OBJECT_ID_REGEX.test(id);
};

export const toIsoString = (value: Date | string): string => {
    return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
};

export const toNullableIsoString = (value: Date | string | null | undefined): string | null => {
    if(!value) {
        return null;
    }
    return toIsoString(value);
};