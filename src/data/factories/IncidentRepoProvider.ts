import { getAuthPostgresPrismaClient } from '../initializeDatabases.js';
import { IncidentRepoPostgres } from '../repositories/IncidentRepoPostgres.js';
import { IIncidentRepo } from '../repositories/interfaces/IIncidentRepo.js';

export class IncidentRepoProvider {
    private static instance: IIncidentRepo | null = null;

    static getIncidentRepo(): IIncidentRepo {
        if(!this.instance) {
            const prismaClient = getAuthPostgresPrismaClient();
            this.instance = new IncidentRepoPostgres(prismaClient);
        }

        return this.instance;
    }
}
