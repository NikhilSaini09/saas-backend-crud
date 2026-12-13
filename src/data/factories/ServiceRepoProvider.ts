import { getAuthPostgresPrismaClient } from '../initializeDatabases.js';
import { IServiceRepo } from '../repositories/interfaces/IServiceRepo.js';
import { ServiceRepoPostgres } from '../repositories/ServiceRepoPostgres.js';

export class ServiceRepoProvider {
    private static instance: IServiceRepo | null = null;

    static getServiceRepo(): IServiceRepo {
        if(!this.instance) {
            const prismaClient = getAuthPostgresPrismaClient();
            this.instance = new ServiceRepoPostgres(prismaClient);
        }

        return this.instance;
    }
}
