import { IRunbookRepo } from '../repositories/interfaces/IRunbookRepo.js';
import { RunbookRepoMongo } from '../repositories/RunbookRepoMongo.js';

export class RunbookRepoProvider {
    private static instance: IRunbookRepo | null = null;

    static getRunbookRepo(): IRunbookRepo {
        if(!this.instance) {
            this.instance = new RunbookRepoMongo();
        }

        return this.instance;
    }
}
