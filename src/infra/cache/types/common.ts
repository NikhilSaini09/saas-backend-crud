import { TPrismaUser } from '../../../data/data.types.js';

export type TCachedPrismaUser = Omit<TPrismaUser, 'createdAt' | 'updatedAt'> & {
    createdAt: string | Date;
    updatedAt: string | Date;
};