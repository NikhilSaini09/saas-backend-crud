import crypto from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { constants as httpConstants } from 'http2';
import type { FastifyRequest } from 'fastify';
import { resolveSafeCsvPath, sanitizeCsvFileName } from '../../../helpers/csvHelper.js';
import { ErrorCodeEnum } from '../../../types/common.js';
import { CSV_STORAGE_DIR, MAX_MULTIPART_HEADER_BYTES } from '../../../types/constants.js';
import { AppError } from '../../../utils/common.js';
import type { TUploadedCsvMeta, TUploadCsvQuery } from '../csv.types.js';

export const uploadedCsvMetaMap = new WeakMap<FastifyRequest, TUploadedCsvMeta>();

type TMultipartParserState = 'PREAMBLE' | 'HEADERS' | 'FILE_BODY' | 'SKIP_PART' | 'DONE';

const extractMultipartBoundary = (contentType: string): string => {
    const match = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
    const boundary = match?.[1] || match?.[2];

    if(!boundary) {
        throw new AppError(
            'Missing multipart boundary in Content-Type header.',
            httpConstants.HTTP_STATUS_BAD_REQUEST,
            ErrorCodeEnum.BAD_REQUEST
        );
    }

    return boundary;
};

const extractFilenameFromHeaders = (headersBlock: string): string | null => {
    const quotedMatch = /filename="([^"]*)"/i.exec(headersBlock);
    if(quotedMatch?.[1]) {
        return quotedMatch[1];
    }

    const unquotedMatch = /filename=([^;\r\n]+)/i.exec(headersBlock);
    return unquotedMatch?.[1]?.trim() || null;
};

const createMultipartFileExtractor = (
    boundary: string,
    onFileName: (fileName: string) => void
): Transform => {
    const firstDelimiter = Buffer.from(`--${boundary}\r\n`);
    const partDelimiter = Buffer.from(`\r\n--${boundary}`);
    const headerEndDelimiter = Buffer.from('\r\n\r\n');

    let state: TMultipartParserState = 'PREAMBLE';
    let sawFilePart = false;
    let buffer: Buffer<ArrayBufferLike> = Buffer.alloc(0);

    return new Transform({
        transform(chunk: Buffer, _encoding, callback) {
            if(state === 'DONE') {
                callback();
                return;
            }

            buffer = buffer.length === 0 ? chunk : Buffer.concat([buffer, chunk]);

            while(buffer.length > 0) {
                if(state === 'PREAMBLE') {
                    const idx = buffer.indexOf(firstDelimiter);
                    if(idx === -1) {
                        if(buffer.length > MAX_MULTIPART_HEADER_BYTES) {
                            callback(new AppError('Malformed multipart preamble.', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST));
                            return;
                        }
                        break;
                    }
                    buffer = Buffer.from(buffer.subarray(idx + firstDelimiter.length));
                    state = 'HEADERS';
                    continue;
                }

                if(state === 'HEADERS') {
                    const headerEndIdx = buffer.indexOf(headerEndDelimiter);
                    if(headerEndIdx === -1) {
                        if(buffer.length > MAX_MULTIPART_HEADER_BYTES) {
                            callback(new AppError('Multipart headers exceed size limit.', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST));
                            return;
                        }
                        break;
                    }

                    const headersStr = buffer.subarray(0, headerEndIdx).toString('utf8');
                    buffer = Buffer.from(buffer.subarray(headerEndIdx + headerEndDelimiter.length));

                    const partFileName = extractFilenameFromHeaders(headersStr);
                    if(partFileName && !sawFilePart) {
                        sawFilePart = true;
                        onFileName(partFileName);
                        state = 'FILE_BODY';
                    } else {
                        state = 'SKIP_PART';
                    }
                    continue;
                }

                if(state === 'SKIP_PART') {
                    const delimIdx = buffer.indexOf(partDelimiter);
                    if(delimIdx === -1) {
                        if(buffer.length > partDelimiter.length) {
                            buffer = Buffer.from(buffer.subarray(buffer.length - partDelimiter.length));
                        }
                        break;
                    }

                    if(buffer.length < delimIdx + partDelimiter.length + 2) {
                        break;
                    }

                    const nextTwo = buffer.subarray(delimIdx + partDelimiter.length, delimIdx + partDelimiter.length + 2).toString('utf8');
                    if(nextTwo === '--') {
                        buffer = Buffer.alloc(0);
                        state = 'DONE';
                        break;
                    }

                    if(nextTwo === '\r\n') {
                        buffer = Buffer.from(buffer.subarray(delimIdx + partDelimiter.length + 2));
                        state = 'HEADERS';
                        continue;
                    }

                    callback(new AppError('Malformed multipart boundary.', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST));
                    return;
                }

                if(state === 'FILE_BODY') {
                    const delimIdx = buffer.indexOf(partDelimiter);
                    if(delimIdx !== -1) {
                        if(delimIdx > 0) {
                            this.push(buffer.subarray(0, delimIdx));
                        }
                        buffer = Buffer.alloc(0);
                        state = 'DONE';
                        break;
                    }

                    if(buffer.length > partDelimiter.length) {
                        const flushEnd = buffer.length - partDelimiter.length;
                        this.push(buffer.subarray(0, flushEnd));
                        buffer = Buffer.from(buffer.subarray(flushEnd));
                    }
                    break;
                }
            }

            callback();
        },

        flush(callback) {
            if(!sawFilePart) {
                callback(new AppError('No CSV file found in multipart/form-data payload.', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST));
                return;
            }

            if(state === 'FILE_BODY') {
                callback(new AppError('Malformed multipart payload: unexpected end of stream.', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST));
                return;
            }

            callback();
        }
    });
};

const getRequestedFileNameHint = (request: FastifyRequest): string | undefined => {
    const query = (request.query || {}) as TUploadCsvQuery;
    const headerValue = request.headers['x-file-name'];
    const headerName = Array.isArray(headerValue) ? headerValue[0] : headerValue;
    return query.fileName || headerName || undefined;
};

const streamCsvToStorage = async (
    request: FastifyRequest,
    payload: IncomingMessage,
    transformStreams: Transform[],
    getMultipartFileName: () => string | undefined
): Promise<{ fileName: string }> => {
    await mkdir(CSV_STORAGE_DIR, { recursive: true });
    const importId = crypto.randomUUID();
    const explicitFileName = getRequestedFileNameHint(request);
    if(explicitFileName) {
        sanitizeCsvFileName(explicitFileName);
    }

    const tempPath = path.join(CSV_STORAGE_DIR, `.upload-${importId}.part`);
    let bytesUploaded = 0;

    const byteCounter = new Transform({
        transform(chunk: Buffer, _encoding, callback) {
            bytesUploaded += chunk.length;
            callback(null, chunk);
        }
    });

    try {
        if(transformStreams.length > 0) {
            await pipeline(payload, ...transformStreams, byteCounter, createWriteStream(tempPath));
        } else {
            await pipeline(payload, byteCounter, createWriteStream(tempPath));
        }

        if(bytesUploaded === 0) {
            throw new AppError('Uploaded CSV payload is empty.', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.BAD_REQUEST);
        }

        const chosenName = explicitFileName || getMultipartFileName() || `upload-${importId}.csv`;
        const finalFileName = sanitizeCsvFileName(chosenName);
        const finalFilePath = resolveSafeCsvPath(finalFileName);

        await rename(tempPath, finalFilePath);

        uploadedCsvMetaMap.set(request, {
            filePath: finalFilePath,
            fileName: finalFileName,
            importId,
            bytesUploaded
        });

        return { fileName: finalFileName };
    } catch(error) {
        await rm(tempPath, { force: true });
        throw error;
    }
};

export const streamRawCsvUpload = async (
    request: FastifyRequest,
    payload: IncomingMessage
): Promise<{ fileName: string }> => {
    return streamCsvToStorage(request, payload, [], () => undefined);
};

export const streamMultipartCsvUpload = async (
    request: FastifyRequest,
    payload: IncomingMessage
): Promise<{ fileName: string }> => {
    const contentType = request.headers['content-type'] || '';
    const boundary = extractMultipartBoundary(contentType);
    let multipartFileName: string | undefined;

    const multipartExtractor = createMultipartFileExtractor(boundary, (name) => {
        multipartFileName = name;
    });

    return streamCsvToStorage(request, payload, [multipartExtractor], () => multipartFileName);
};
