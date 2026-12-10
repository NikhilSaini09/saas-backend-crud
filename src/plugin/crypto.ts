import crypto from 'crypto';
import { promisify } from 'util';
import fp from 'fastify-plugin';
import { appLogger } from '../logger.js';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const SCRYPT_KEY_LENGTH = 64;
const DEFAULT_TOKEN_MAX_AGE_MS = 15 * 60 * 1000;

const scryptAsync = promisify(crypto.scrypt);

const deriveAesKey = (secret: string): Buffer =>
    crypto.createHash('sha256').update(secret).digest();

const base64UrlEncode = (buffer: Buffer): string =>
    buffer.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

const base64UrlDecode = (str: string): Buffer =>
    Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

export const hashToken = (token: string): string =>
    crypto.createHash('sha256').update(token).digest('hex');

export const hashPassword = async (password: string): Promise<string> => {
    const salt = crypto.randomBytes(16).toString('hex');
    const derivedKey = (await scryptAsync(password, salt, SCRYPT_KEY_LENGTH)) as Buffer;
    return `scrypt:${salt}:${derivedKey.toString('hex')}`;
};

export const verifyPassword = async (password: string, storedHash: string): Promise<boolean> => {
    const parts = storedHash.split(':');
    if(parts.length !== 3 || parts[0] !== 'scrypt') {
        return false;
    }

    const [, salt, keyHex] = parts;
    if(!salt || !keyHex) {
        return false;
    }

    const expectedKey = Buffer.from(keyHex, 'hex');
    const derivedKey = (await scryptAsync(password, salt, expectedKey.length)) as Buffer;
    if(derivedKey.length !== expectedKey.length) {
        return false;
    }

    return crypto.timingSafeEqual(derivedKey, expectedKey);
};

const encrypt = (data: string, key: Buffer): string => {
    try {
        const iv = crypto.randomBytes(IV_LENGTH);
        const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

        let encrypted = cipher.update(data, 'utf8');
        encrypted = Buffer.concat([encrypted, cipher.final()]);
        const authTag = cipher.getAuthTag();

        return `${base64UrlEncode(iv)}.${base64UrlEncode(authTag)}.${base64UrlEncode(encrypted)}`;
    } catch(error) {
        appLogger.error(error, 'Encryption failed');
        throw new Error('Invalid token data');
    }
};

const decrypt = (token: string, key: Buffer): string => {
    try {
        const parts = token.split('.');
        if(parts.length !== 3) {
            throw new Error('Malformed encrypted token');
        }

        const [ivBase64, authTagBase64, encryptedBase64] = parts;
        if(!ivBase64 || !authTagBase64 || !encryptedBase64) {
            throw new Error('Malformed encrypted token');
        }

        const iv = base64UrlDecode(ivBase64);
        const authTag = base64UrlDecode(authTagBase64);
        const encrypted = base64UrlDecode(encryptedBase64);

        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(authTag);

        let decrypted = decipher.update(encrypted, undefined, 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    } catch(error) {
        appLogger.error(error, 'Decryption failed');
        throw new Error('Invalid token');
    }
};

const generateEncryptedToken = (email: string, key: Buffer): string => {
    const payload = JSON.stringify({ email, timestamp: Date.now() });
    return encrypt(payload, key);
};

const decryptEncryptedToken = (
    token: string,
    key: Buffer,
    maxAgeMs: number = DEFAULT_TOKEN_MAX_AGE_MS
): { email: string; timestamp: number } => {
    const decrypted = decrypt(token, key);
    const parsed = JSON.parse(decrypted) as { email?: string; timestamp?: number };

    if(!parsed.email || typeof parsed.timestamp !== 'number') {
        throw new Error('Invalid decrypted payload structure');
    }

    if(Date.now() - parsed.timestamp > maxAgeMs) {
        throw new Error('Encrypted token expired');
    }

    return { email: parsed.email, timestamp: parsed.timestamp };
};

const cryptoPlugin: FastifyPluginAsync = async (server: FastifyInstance) => {
    const encryptionKey = deriveAesKey(server.config.ENCRYPTION_SECRET);

    server.decorate('encryptSessionId', (sessionId: string) => encrypt(sessionId, encryptionKey));
    server.decorate('decryptSessionToken', (token: string) => decrypt(token, encryptionKey));

    server.decorate('generateEncryptedToken', (email: string) => generateEncryptedToken(email, encryptionKey));
    server.decorate('decryptEncryptedToken', (token: string, maxAgeMs?: number) =>
        decryptEncryptedToken(token, encryptionKey, maxAgeMs)
    );

    server.decorate('hashPassword', hashPassword);
    server.decorate('verifyPassword', verifyPassword);
    server.decorate('hashToken', hashToken);
};

declare module 'fastify' {
    interface FastifyInstance {
        encryptSessionId: (sessionId: string) => string;
        decryptSessionToken: (token: string) => string;
        generateEncryptedToken: (email: string) => string;
        decryptEncryptedToken: (token: string, maxAgeMs?: number) => { email: string; timestamp: number };
        hashPassword: (password: string) => Promise<string>;
        verifyPassword: (password: string, storedHash: string) => Promise<boolean>;
        hashToken: (token: string) => string;
    }
}

export default fp(cryptoPlugin);