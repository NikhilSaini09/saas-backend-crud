import { getAuthPostgresPrismaClient } from '../initializeDatabases.js';
import { AdminRepoPostgres } from '../repositories/AdminRepoPostgres.js';
import { IAdminRepo } from '../repositories/interfaces/IAdminRepo.js';

export class AdminRepoProvider {
    private static instance: IAdminRepo | null = null;

    static getAdminRepo(): IAdminRepo {
        if(!this.instance) {
            const adminPostgresPrismaClient = getAuthPostgresPrismaClient();
            this.instance = new AdminRepoPostgres(adminPostgresPrismaClient);
        }
            
        return this.instance;;
    }
}