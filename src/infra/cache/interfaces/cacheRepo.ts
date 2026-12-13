import type { Redis } from 'ioredis';
import { TAny } from '../../../types/common.js';

export interface ICacheRepository {
    connect(connectionDetails: TAny): Promise<void>;
    stats(): Promise<TAny>;
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T, ttl: number): Promise<void>;
    delete(key: string): Promise<void>;
    deleteByPrefix(prefix: string): Promise<void>;
    clearAll(): Promise<void>;
    ttl(key: string): Promise<number>;
    expire(key: string, seconds: number): Promise<void>;
    pushToBuffer<T>(bufferKey: string, value: T): Promise<boolean>;
    popBatchFromBuffer<T>(bufferKey: string, count: number): Promise<T[]>;
    getBufferLength(bufferKey: string): Promise<number>;
    acquireFlushScheduleFlag(flagKey: string, ttlSeconds: number): Promise<boolean>;
    clearFlushScheduleFlag(flagKey: string): Promise<void>;
    getClient(): Redis | null;
    disconnect(): Promise<void>;
}