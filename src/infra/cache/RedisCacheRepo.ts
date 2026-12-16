import { Redis } from 'ioredis';
import { TAny } from '../../types/common.js';
import { ICacheRepository } from './interfaces/cacheRepo.js';
import { processConfig } from '../../plugin/config.js';
import { appLogger } from '../../logger.js';
import { ATOMIC_LPOP_BATCH_SCRIPT, CACHE_KEY_PREFIX } from '../../types/constants.js';

export class RedisCacheRepository implements ICacheRepository {
    private redis: Redis | null = null;
    private isConnected = false;
    private readonly retryDelayMs = (Number.isFinite(Number(processConfig.REDIS_RETRY_IN_MILLISECONDS)) &&
        Number(processConfig.REDIS_RETRY_IN_MILLISECONDS) > 0) ? Number(processConfig.REDIS_RETRY_IN_MILLISECONDS) : 2000;

    constructor() {}

    private isReady(): boolean {
        return Boolean(this.isConnected && this.redis && this.redis.status === 'ready');
    }

    private formatCacheKey(key: string): string {
        return key.startsWith(CACHE_KEY_PREFIX) ? key : `${CACHE_KEY_PREFIX}${key}`;
    }

    private calculateCacheHitRatio(data: Record<string, string>) {
        const hits = parseInt(data['keyspace_hits'] || '0', 10);
        const misses = parseInt(data['keyspace_misses'] || '0', 10);
        return hits + misses > 0 ? (hits / (hits + misses)).toFixed(2) : 'N/A';
    }

    private parseRedisInfo(info: string) {
        const lines = info.split('\n');
        const data: Record<string, string> = {};

        for(const line of lines) {
            if(line && !line.startsWith('#')) {
                const idx = line.indexOf(':');
                if(idx > 0) {
                    const key = line.slice(0, idx).trim();
                    const value = line.slice(idx + 1).trim();
                    if(key && value) {
                        data[key] = value;
                    }
                }
            }
        }

        return {
            server: {
                redisVersion: data['redis_version'],
                uptimeDays: data['uptime_in_days'],
                os: data['os'],
                mode: data['redis_mode']
            },
            connections: {
                connectedClients: parseInt(data['connected_clients'] || '0', 10),
                blockedClients: parseInt(data['blocked_clients'] || '0', 10),
                totalConnectionsReceived: parseInt(data['total_connections_received'] || '0', 10)
            },
            memory: {
                usedMemory: data['used_memory'],
                peakMemory: data['used_memory_peak'],
                fragmentationRatio: parseFloat(data['mem_fragmentation_ratio'] || '0')
            },
            performance: {
                totalCommandsProcessed: parseInt(data['total_commands_processed'] || '0', 10),
                opsPerSec: parseInt(data['instantaneous_ops_per_sec'] || '0', 10),
                cacheHitRatio: this.calculateCacheHitRatio(data)
            },
            persistence: {
                rdbChangesSinceLastSave: parseInt(data['rdb_changes_since_last_save'] || '0', 10),
                aofEnabled: data['aof_enabled'] === '1'
            },
            cpu: {
                usedCpuSys: parseFloat(data['used_cpu_sys'] || '0'),
                usedCpuUser: parseFloat(data['used_cpu_user'] || '0')
            }
        };
    }

    private async scanAndDelete(pattern: string, cursor = '0'): Promise<void> {
        if(!this.redis || !this.isReady()) return;

        try {
            const [nextCursor, keys] = await this.redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
            if(keys.length > 0) {
                await this.redis.unlink(...keys);
            }

            if(nextCursor !== '0') {
                await this.scanAndDelete(pattern, nextCursor);
            }
        } catch(error) {
            appLogger.warn({ error, pattern }, 'Failed to scan and delete keys from Redis.');
        }
    }

    async connect(connectionDetails: TAny): Promise<void> {
        const { host, port, password } = connectionDetails;
        appLogger.info({ host, port, hasPassword: Boolean(password) }, 'Connecting to Redis.');
        this.redis = new Redis({
            host,
            port,
            ...(password ? { password } : {}),
            enableOfflineQueue: false,
            retryStrategy: (times: number) => Math.min(times * this.retryDelayMs, 30000),
            connectTimeout: 30000
        });

        this.redis.on('ready', () => {
            appLogger.info('Redis ready.');
            this.isConnected = true;
        });

        this.redis.on('error', (err: Error) => {
            appLogger.error(err, 'Redis connection error.');
            this.isConnected = false;
        });

        this.redis.on('close', () => {
            this.isConnected = false;
        });

        this.redis.on('end', () => {
            appLogger.warn('Redis connection ended.');
            this.isConnected = false;
        });

        try {
            if(this.redis.status !== 'ready') {
                const client = this.redis;
                await new Promise<void>((resolve, reject) => {
                    const timer = setTimeout(() => {
                        cleanup();
                        reject(new Error('Redis initial connection timeout'));
                    }, 5000);

                    const onReady = () => {
                        cleanup();
                        resolve();
                    };

                    const onError = (err: Error) => {
                        cleanup();
                        reject(err);
                    };

                    const cleanup = () => {
                        clearTimeout(timer);
                        client.off('ready', onReady);
                        client.off('error', onError);
                    };

                    client.once('ready', onReady);
                    client.once('error', onError);
                });
            }

            await this.redis.ping();
            this.isConnected = true;
        } catch(error) {
            appLogger.warn(error, 'Redis is unavailable, falling back to database.');
            this.isConnected = false;
        }
    }

    async stats(): Promise<TAny> {
        if(!this.isReady() || !this.redis) return null;

        const info = await this.redis.info();
        return this.parseRedisInfo(info);
    }

    async get<T>(key: string): Promise<T | null> {
        if(!this.isReady() || !this.redis) return null;

        try {
            const data = await this.redis.get(this.formatCacheKey(key));
            return data ? (JSON.parse(data) as T) : null;
        } catch(error) {
            appLogger.warn({ error, key }, 'Failed to read or parse cached value from Redis.');
            return null;
        }
    }

    async set<T>(key: string, value: T, ttl: number): Promise<void> {
        if(!this.isReady() || !this.redis) return;
        try {
            await this.redis.set(this.formatCacheKey(key), JSON.stringify(value), 'EX', ttl);
        } catch(error) {
            appLogger.warn({ error, key }, 'Failed to write cached value to Redis.');
        }
    }

    async delete(key: string): Promise<void> {
        if(!this.isReady() || !this.redis) return;

        try {
            await this.redis.del(this.formatCacheKey(key));
        } catch(error) {
            appLogger.warn({ error, key }, 'Failed to delete cached key from Redis.');
        }
    }

    async deleteByPrefix(prefix: string): Promise<void> {
        await this.scanAndDelete(`${this.formatCacheKey(prefix)}*`);
    }

    async disconnect(): Promise<void> {
        if(!this.redis) return;

        try {
            if(this.isConnected) {
                await this.redis.quit();
            } else {
                this.redis.disconnect();
            }
        } catch(error) {
            appLogger.warn(error, 'Error quitting Redis client, forcing disconnect.');
            this.redis.disconnect();
        } finally {
            this.isConnected = false;
        }
    }

    async clearAll(): Promise<void> {
        await this.scanAndDelete(`${CACHE_KEY_PREFIX}*`);
    }

    async ttl(key: string): Promise<number> {
        if(!this.isReady() || !this.redis) return -2;
        return this.redis.ttl(this.formatCacheKey(key));
    }

    async expire(key: string, seconds: number): Promise<void> {
        if(!this.isReady() || !this.redis) return;
        await this.redis.expire(this.formatCacheKey(key), seconds);
    }

    async pushToBuffer<T>(bufferKey: string, value: T): Promise<boolean> {
        if(!this.isReady() || !this.redis) return false;
        try {
            await this.redis.rpush(bufferKey, JSON.stringify(value));
            return true;
        } catch(error) {
            appLogger.warn({ error, bufferKey }, 'Failed to push item to Redis buffer.');
            return false;
        }
    }

    async popBatchFromBuffer<T>(bufferKey: string, count: number): Promise<T[]> {
        if(!this.isReady() || !this.redis || count <= 0) return [];

        const rawItems = (await this.redis.eval(ATOMIC_LPOP_BATCH_SCRIPT, 1, bufferKey, count)) as string[];
        if(!Array.isArray(rawItems) || rawItems.length === 0) {
            return [];
        }

        const parsedItems: T[] = [];
        for(const rawItem of rawItems) {
            try {
                parsedItems.push(JSON.parse(rawItem) as T);
            } catch(error) {
                appLogger.error({ error, bufferKey }, 'Dropping unparseable entry from Redis batch buffer.');
            }
        }

        return parsedItems;
    }

    async getBufferLength(bufferKey: string): Promise<number> {
        if(!this.isReady() || !this.redis) return 0;
        try {
            const length = await this.redis.llen(bufferKey);
            return length;
        } catch(error) {
            appLogger.warn(error, 'get buffer length failed returning 0.');
            return 0;
        }
    }

    async acquireFlushScheduleFlag(flagKey: string, ttlSeconds: number): Promise<boolean> {
        if(!this.isReady() || !this.redis) return false;
        try {
            const result = await this.redis.set(flagKey, '1', 'EX', ttlSeconds, 'NX');
            return result === 'OK';
        } catch(error) {
            appLogger.warn({ error, flagKey }, 'Failed to acquire flush schedule flag.');
            return false;
        }
    }

    async clearFlushScheduleFlag(flagKey: string): Promise<void> {
        if(!this.isReady() || !this.redis) return;
        try {
            await this.redis.del(flagKey);
        } catch(error) {
            appLogger.warn({ error, flagKey }, 'Failed to clear flush schedule flag.');
        }
    }

    getClient(): Redis | null {
        return this.redis;
    }
}