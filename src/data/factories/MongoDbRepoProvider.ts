import { AuditRepoMongo } from '../repositories/AuditRepoMongo.js';
import { IMongoRepo } from '../repositories/interfaces/IMongoRepo.js';

export class MongoDbRepoProvider {
    private static instance: IMongoRepo | null = null;

    static getMongoDbRepo(): IMongoRepo {
        if(!this.instance) {
            this.instance = new AuditRepoMongo();
        }

        return this.instance;
    }
}