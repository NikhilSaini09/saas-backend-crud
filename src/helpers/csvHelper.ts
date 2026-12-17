import path from 'node:path';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum } from '../types/common.js';
import { CSV_STORAGE_DIR } from '../types/constants.js';
import { AppError } from '../utils/common.js';

export const sanitizeCsvFileName = (rawName: string): string => {
    const trimmed = rawName.trim();
    const baseName = path.basename(trimmed)
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .replace(/^\.+/, '');

    if(!baseName) {
        throw new AppError('Invalid CSV file name.', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
    }

    const withExtension = baseName.toLowerCase().endsWith('.csv') ? baseName : `${baseName}.csv`;
    if(withExtension === '.csv') {
        throw new AppError('Invalid CSV file name.', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
    }

    return withExtension;
};

export const resolveSafeCsvPath = (fileName: string): string => {
    const safeName = sanitizeCsvFileName(fileName);
    const resolved = path.resolve(CSV_STORAGE_DIR, safeName);

    if(!resolved.startsWith(`${CSV_STORAGE_DIR}${path.sep}`)) {
        throw new AppError('Invalid CSV storage path.', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
    }

    return resolved;
};

export const deriveCsvFileNameFromUrl = (rawUrl: string): string => {
    const parsed = validateCsvDownloadUrl(rawUrl);
    const pathSegment = path.basename(parsed.pathname);

    if(pathSegment && pathSegment !== '/') {
        return sanitizeCsvFileName(pathSegment);
    }

    return sanitizeCsvFileName(`download-${Date.now()}.csv`);
};

export const validateCsvDownloadUrl = (rawUrl: string): URL => {
    let parsed: URL;
    try {
        parsed = new URL(rawUrl);
    } catch {
        throw new AppError('Invalid download URL.', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
    }

    if(parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new AppError(
            'Download URL must use http or https protocol.',
            httpConstants.HTTP_STATUS_BAD_REQUEST,
            ErrorCodeEnum.BAD_REQUEST
        );
    }

    return parsed;
};
