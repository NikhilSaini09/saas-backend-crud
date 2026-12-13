import type { Redis } from 'ioredis';
import { TAny } from '../../types/common.js';
import { ICacheRepository } from './interfaces/cacheRepo.js';
import { RedisCacheRepository } from './RedisCacheRepo.js';

class CacheService implements ICacheRepository {
    private cacheRepo: RedisCacheRepository;

    constructor() {
        this.cacheRepo = new RedisCacheRepository();
    }

    async connect(connectionDetails: TAny): Promise<void> {
        return this.cacheRepo.connect(connectionDetails);
    }

    async stats(): Promise<TAny> {
        return this.cacheRepo.stats();
    }

    async get<T>(key: string): Promise<T | null> {
        return this.cacheRepo.get<T>(key);
    }

    async set<T>(key: string, value: T, ttl: number): Promise<void> {
        await this.cacheRepo.set<T>(key, value, ttl);
    }

    async delete(key: string): Promise<void> {
        await this.cacheRepo.delete(key);
    }

    async deleteByPrefix(prefix: string): Promise<void> {
        await this.cacheRepo.deleteByPrefix(prefix);
    }

    async disconnect(): Promise<void> {
        await this.cacheRepo.disconnect();
    }

    async clearAll(): Promise<void> {
        await this.cacheRepo.clearAll();
    }

    async ttl(key: string): Promise<number> {
        return this.cacheRepo.ttl(key);
    }

    async expire(key: string, seconds: number): Promise<void> {
        await this.cacheRepo.expire(key, seconds);
    }

    async pushToBuffer<T>(bufferKey: string, value: T): Promise<boolean> {
        return this.cacheRepo.pushToBuffer<T>(bufferKey, value);
    }

    async popBatchFromBuffer<T>(bufferKey: string, count: number): Promise<T[]> {
        return this.cacheRepo.popBatchFromBuffer<T>(bufferKey, count);
    }

    async getBufferLength(bufferKey: string): Promise<number> {
        return this.cacheRepo.getBufferLength(bufferKey);
    }

    async acquireFlushScheduleFlag(flagKey: string, ttlSeconds: number): Promise<boolean> {
        return this.cacheRepo.acquireFlushScheduleFlag(flagKey, ttlSeconds);
    }

    async clearFlushScheduleFlag(flagKey: string): Promise<void> {
        await this.cacheRepo.clearFlushScheduleFlag(flagKey);
    }

    getClient(): Redis | null {
        return this.cacheRepo.getClient();
    }
}

export const cacheService = new CacheService();