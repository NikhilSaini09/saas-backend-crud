import {
    TCreateRunbookInput,
    TPaginatedResult,
    TRunbookRecord,
    TUpdateRunbookInput
} from '../../data.types.js';

export interface IRunbookRepo {
    createRunbook(data: TCreateRunbookInput): Promise<TRunbookRecord>;
    listRunbooks(
        orgId: number,
        serviceId: number | undefined,
        skip: number,
        limit: number
    ): Promise<TPaginatedResult<TRunbookRecord>>;
    getRunbookById(runbookId: string): Promise<TRunbookRecord | null>;
    getOrgIdByRunbookId(runbookId: string): Promise<number | null>;
    updateRunbook(runbookId: string, data: TUpdateRunbookInput): Promise<TRunbookRecord | null>;
    deleteRunbook(runbookId: string): Promise<boolean>;
}
