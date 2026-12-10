import pino, { LoggerOptions } from 'pino';

const valuesToBeRedactInLogs = [
    'clientId',
    'dob',
    'email',
    '*.email',
    '*.*.email',
    'hashPassword',
    'passwordHash',
    '*.passwordHash',
    '*.*.passwordHash',
    'password',
    '*.password',
    '*.*.password',
    'req.body.password',
    'newPassword',
    '*.newPassword',
    '*.*.newPassword',
    'currentPassword',
    '*.currentPassword',
    'phoneNumber',
    '*.phoneNumber',
    'token',
    '*.token',
    'refreshToken',
    '*.refreshToken',
    'accessToken',
    '*.accessToken',
    'authorization',
    '*.authorization',
    'req.headers.authorization',
    'REDIS_PASSWORD',
    'JWT_SECRET',
    'ENCRYPTION_SECRET'
];

export const loggerConfig: LoggerOptions = {
    level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
    base: undefined,
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
        paths: valuesToBeRedactInLogs,
        censor: '**********'
    }
};

export const appLogger = pino(
    loggerConfig,
    // pino.destination('./logs/app.log')
);