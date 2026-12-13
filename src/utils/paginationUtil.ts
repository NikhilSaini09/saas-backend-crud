import { TPaginationMeta } from '../types/common.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../types/constants.js';

export type TNormalizedPagination = {
    page: number;
    limit: number;
    skip: number;
};

export const normalizePagination = (page?: number, limit?: number): TNormalizedPagination => {
    const safePage = typeof page === 'number' && Number.isInteger(page) && page > 0 ? page : 1;
    const rawLimit = typeof limit === 'number' && Number.isInteger(limit) && limit > 0 ? limit : DEFAULT_PAGE_LIMIT;
    const safeLimit = Math.min(rawLimit, MAX_PAGE_LIMIT);

    return {
        page: safePage,
        limit: safeLimit,
        skip: (safePage - 1) * safeLimit
    };
};

export const buildPaginationMeta = (page: number, limit: number, total: number): TPaginationMeta => ({
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit)
});
