import pino, { LoggerOptions } from 'pino';

const valuesToBeRedactInLogs = [
    'userId',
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

const logLevel = process.env.NODE_ENV === 'development' ? 'debug' : 'info';
const isProduction = process.env.NODE_ENV === 'production';

export const loggerConfig: LoggerOptions = {
    level: logLevel,
    base: undefined,
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
        paths: valuesToBeRedactInLogs,
        censor: '**********'
    }
};

const logStreams: pino.StreamEntry[] = [
    { level: logLevel, stream: process.stdout }
];

if(!isProduction) {
    logStreams.push({
        level: logLevel,
        stream: pino.destination({
            dest: './logs/app.log',
            mkdir: true,
            sync: false
        })
    });
}

export const appLogger = pino(
    loggerConfig,
    pino.multistream(logStreams)
);