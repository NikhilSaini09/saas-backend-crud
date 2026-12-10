import { JobsOptions, Queue } from 'bullmq';
import { TAny } from '../../types/common.js';
import { JobTypes } from './job.types.js';
import { bullmqRedisConfig } from '../../plugin/config.js';

export class BaseQueue {
    protected queue: Queue;

    constructor(queueName: JobTypes.QueueNameEnum, defaultJobOptions?: JobsOptions) {
        this.queue = new Queue(queueName, {
            connection: bullmqRedisConfig,
            defaultJobOptions: {
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 1000
                },
                removeOnComplete: {
                    age: 3600,
                    count: 500
                },
                removeOnFail: {
                    age: 86400
                },
                ...defaultJobOptions
            }
        });
    }

    public getQueue(): Queue {
        return this.queue;
    }

    public getJobs() {
        return this.queue.getJobs();
    }

    public getJobDetails(jobId: string) {
        return this.queue.getJob(jobId);
    }

    public addJobToQueue(
        jobType: JobTypes.JobTypeEnum,
        jobData: TAny,
        jobOptions?: JobTypes.TJobOptions
    ) {
        return this.queue.add(jobType, jobData, jobOptions);
    }

    public async upsertScheduler(
        schedulerId: string,
        everyMs: number,
        jobType: JobTypes.JobTypeEnum,
        jobData: TAny,
        jobOptions?: JobTypes.TJobOptions
    ) {
        return this.queue.upsertJobScheduler(
            schedulerId,
            { every: everyMs },
            {
                name: jobType,
                data: jobData,
                opts: jobOptions
            }
        );
    }

    public async clearJobById(jobId: string): Promise<void> {
        const job = await this.queue.getJob(jobId);
        if(job) {
            await job.remove();
        }
    }

    public clearCompletedJobs() {
        return this.queue.clean(0, 1000, JobTypes.JobStatusEnum.COMPLETED);
    }

    public clearFailedJobs() {
        return this.queue.clean(0, 1000, JobTypes.JobStatusEnum.FAILED);
    }

    public clearDelayedJobs() {
        return this.queue.clean(0, 1000, JobTypes.JobStatusEnum.DELAYED);
    }

    public removeWaitingOrDelayedJobs() {
        return this.queue.drain();
    }

    public obliterateAllJobs() {
        return this.queue.obliterate({ force: true });
    }

    public async close(): Promise<void> {
        await this.queue.close();
    }
}