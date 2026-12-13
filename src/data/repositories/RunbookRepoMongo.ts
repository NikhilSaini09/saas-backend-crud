import { Model } from 'mongoose';
import { cacheService } from '../../infra/cache/CacheService.js';
import { RunbookStepTypeEnum, SeverityEnum } from '../../types/common.js';
import { ROLE_CACHE_TTL_SECONDS } from '../../types/constants.js';
import { getRunbookOrgCacheKey } from '../../utils/cacheUtil.js';
import { isValidObjectId } from '../../utils/slugUtil.js';
import {
    TCreateRunbookInput,
    TPaginatedResult,
    TRunbookRecord,
    TUpdateRunbookInput
} from '../data.types.js';
import { IRunbook, Runbooks } from '../models/runbook.js';
import { IRunbookRepo } from './interfaces/IRunbookRepo.js';

type TLeanRunbookDoc = {
    _id: unknown;
    orgId: number;
    serviceId: number;
    name: string;
    triggerSeverities?: SeverityEnum[];
    steps?: Array<{
        order: number;
        title: string;
        stepType: RunbookStepTypeEnum;
        config: unknown | null;
    }>;
    createdAt: Date;
    updatedAt: Date;
};

const mapRunbookRecord = (doc: TLeanRunbookDoc): TRunbookRecord => ({
    _id: String(doc._id),
    orgId: doc.orgId,
    serviceId: doc.serviceId,
    name: doc.name,
    triggerSeverities: doc.triggerSeverities ?? [],
    steps: doc.steps ?? [],
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
});

export class RunbookRepoMongo implements IRunbookRepo {
    private runbookCollection: Model<IRunbook>;

    constructor() {
        this.runbookCollection = Runbooks;
    }

    async createRunbook(data: TCreateRunbookInput): Promise<TRunbookRecord> {
        const created = await this.runbookCollection.create({
            orgId: data.orgId,
            serviceId: data.serviceId,
            name: data.name,
            triggerSeverities: data.triggerSeverities ?? [],
            steps: data.steps ?? []
        });

        return mapRunbookRecord(created.toObject() as TLeanRunbookDoc);
    }

    async listRunbooks(
        orgId: number,
        serviceId: number | undefined,
        skip: number,
        limit: number
    ): Promise<TPaginatedResult<TRunbookRecord>> {
        const query: Record<string, unknown> = { orgId };
        if(typeof serviceId === 'number') {
            query.serviceId = serviceId;
        }

        const [docs, total] = await Promise.all([
            this.runbookCollection
                .find(query)
                .sort({ updatedAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean<TLeanRunbookDoc[]>()
                .exec(),
            this.runbookCollection.countDocuments(query)
        ]);

        return {
            items: docs.map(mapRunbookRecord),
            total
        };
    }

    async getRunbookById(runbookId: string): Promise<TRunbookRecord | null> {
        if(!isValidObjectId(runbookId)) {
            return null;
        }

        const doc = await this.runbookCollection
            .findById(runbookId)
            .lean<TLeanRunbookDoc | null>()
            .exec();

        return doc ? mapRunbookRecord(doc) : null;
    }

    async getOrgIdByRunbookId(runbookId: string): Promise<number | null> {
        if(!isValidObjectId(runbookId)) {
            return null;
        }

        const cacheKey = getRunbookOrgCacheKey(runbookId);
        const cached = await cacheService.get<number>(cacheKey);
        if(cached !== null) {
            return cached;
        }

        const doc = await this.runbookCollection
            .findById(runbookId)
            .select({ orgId: 1 })
            .lean<{ orgId: number } | null>()
            .exec();

        const orgId = doc?.orgId ?? null;
        if(orgId !== null) {
            await cacheService.set(cacheKey, orgId, ROLE_CACHE_TTL_SECONDS);
        }
        return orgId;
    }

    async updateRunbook(runbookId: string, data: TUpdateRunbookInput): Promise<TRunbookRecord | null> {
        if(!isValidObjectId(runbookId)) {
            return null;
        }

        const doc = await this.runbookCollection
            .findByIdAndUpdate(runbookId, data, { new: true, runValidators: true })
            .lean<TLeanRunbookDoc | null>()
            .exec();

        return doc ? mapRunbookRecord(doc) : null;
    }

    async deleteRunbook(runbookId: string): Promise<boolean> {
        if(!isValidObjectId(runbookId)) {
            return false;
        }

        const result = await this.runbookCollection.findByIdAndDelete(runbookId).exec();
        return Boolean(result);
    }
}
