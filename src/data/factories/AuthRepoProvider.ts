import { getAuthPostgresPrismaClient } from '../initializeDatabases.js';
import { AuthRepoPostgres } from '../repositories/AuthRepoPostgres.js';
import { IAuthRepo } from '../repositories/interfaces/IAuthRepo.js';

export class AuthRepoProvider {
    private static instance: IAuthRepo | null = null;

    static getAuthRepo(): IAuthRepo {
        if(!this.instance) {
            const authPostgresPrismaClient = getAuthPostgresPrismaClient();
            this.instance = new AuthRepoPostgres(authPostgresPrismaClient);
        }

        return this.instance;
    }
}