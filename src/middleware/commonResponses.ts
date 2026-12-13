import { ErrorCodeEnum, StatusEnum, TErrorResult } from '../types/common.js';

export const unauthorizedErrorResponse: TErrorResult = {
    status: StatusEnum.FAILURE,
    error: {
        message: 'Authentication failed',
        code: ErrorCodeEnum.AUTHENTICATION_FAILED
    }
};

export const unexpectedInternalServerErrorResponse: TErrorResult = {
    status: StatusEnum.FAILURE,
    error: {
        message: 'Unexpected error occurred',
        code: ErrorCodeEnum.INTERNAL_SERVER_ERROR
    }
};

export const userMissingErrorResponse: TErrorResult = {
    status: StatusEnum.FAILURE,
    error: {
        message: 'User missing',
        code: ErrorCodeEnum.ACCESS_DENIED
    }
};

export const createErrorResponse = (
    message: string,
    code: ErrorCodeEnum
): TErrorResult => {
    return {
        status: StatusEnum.FAILURE,
        error: {
            message: message || '',
            code: code || ErrorCodeEnum.INTERNAL_SERVER_ERROR
        }
    };
};