import { ITimelineRepo } from '../repositories/interfaces/ITimelineRepo.js';
import { TimelineRepoMongo } from '../repositories/TimelineRepoMongo.js';

export class TimelineRepoProvider {
    private static instance: ITimelineRepo | null = null;

    static getTimelineRepo(): ITimelineRepo {
        if(!this.instance) {
            this.instance = new TimelineRepoMongo();
        }

        return this.instance;
    }
}
