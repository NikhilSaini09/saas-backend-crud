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

export const loggerConfig: LoggerOptions = {
    level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
    base: undefined,
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
        paths: valuesToBeRedactInLogs,
        censor: '**********'
    }
};

const logStreams: pino.StreamEntry[] = [
    {
        level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
        stream: process.stdout
    }
];

if(process.env.NODE_ENV !== 'production') {
    logStreams.push({
        level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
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