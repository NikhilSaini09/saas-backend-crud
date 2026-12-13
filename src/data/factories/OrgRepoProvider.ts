import { getAuthPostgresPrismaClient } from '../initializeDatabases.js';
import { IOrgRepo } from '../repositories/interfaces/IOrgRepo.js';
import { OrgRepoPostgres } from '../repositories/OrgRepoPostgres.js';

export class OrgRepoProvider {
    private static instance: IOrgRepo | null = null;

    static getOrgRepo(): IOrgRepo {
        if(!this.instance) {
            const prismaClient = getAuthPostgresPrismaClient();
            this.instance = new OrgRepoPostgres(prismaClient);
        }

        return this.instance;
    }
}
