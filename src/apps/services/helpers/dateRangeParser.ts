import { ErrorCodeEnum } from '../../../types/common.js';
import { AppError } from '../../../utils/common.js';
import { constants as httpConstants } from 'http2';

export function parseDateRange(startStr: string, endStr: string): { shiftStart: Date; shiftEnd: Date } {
    const shiftStart = new Date(startStr);
    const shiftEnd = new Date(endStr);
    if(Number.isNaN(shiftStart.getTime()) || Number.isNaN(shiftEnd.getTime())) {
        throw new AppError('Invalid shiftStart or shiftEnd date', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
    }
    if(shiftEnd <= shiftStart) {
        throw new AppError('shiftEnd must be later than shiftStart', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
    }
    return { shiftStart, shiftEnd };
};