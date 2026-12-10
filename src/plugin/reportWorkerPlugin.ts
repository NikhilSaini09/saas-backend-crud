import fp from 'fastify-plugin';
import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ReportJobQueue } from '../infra/job/ReportJobQueue.js';
import { ReportWorker } from '../infra/job/ReportWorker.js';
import { AuditLogQueue } from '../infra/job/AuditLogQueue.js';
import { AuditLogWorker } from '../infra/job/AuditLogWorker.js';
import { SuperAdminAlertQueue } from '../infra/job/SuperAdminAlertQueue.js';
import { SuperAdminAlertWorker } from '../infra/job/SuperAdminAlertWorker.js';

const reportWorkerPlugin: FastifyPluginAsync = async (server: FastifyInstance) => {
    const reportJobQueue = new ReportJobQueue();
    const auditLogQueue = new AuditLogQueue();
    const superAdminAlertQueue = new SuperAdminAlertQueue();

    const reportWorker = new ReportWorker();
    const auditLogWorker = new AuditLogWorker(auditLogQueue);
    const superAdminAlertWorker = new SuperAdminAlertWorker(superAdminAlertQueue);

    try {
        await Promise.all([
            auditLogQueue.registerFlushScheduler(),
            superAdminAlertQueue.registerFlushScheduler()
        ]);
    } catch(error) {
        server.log.warn(error, 'Failed to register BullMQ batch flush schedulers; Redis may be unavailable.');
    }

    server.decorate('reportJobQueue', reportJobQueue);
    server.decorate('auditLogQueue', auditLogQueue);
    server.decorate('superAdminAlertQueue', superAdminAlertQueue);
    server.log.info('BullMQ queues, workers, and batch flush schedulers started.');

    server.addHook('onClose', async (instance: FastifyInstance) => {
        instance.log.info('Flushing Redis buffers and closing BullMQ workers and queues.');

        await Promise.allSettled([
            auditLogQueue.flushRemainingOnShutdown(),
            superAdminAlertQueue.flushRemainingOnShutdown()
        ]);

        await Promise.allSettled([
            reportWorker.close(),
            auditLogWorker.close(),
            superAdminAlertWorker.close()
        ]);

        await Promise.allSettled([
            instance.reportJobQueue.close(),
            instance.auditLogQueue.close(),
            instance.superAdminAlertQueue.close()
        ]);
    });
};

declare module 'fastify' {
    interface FastifyInstance {
        reportJobQueue: ReportJobQueue;
        auditLogQueue: AuditLogQueue;
        superAdminAlertQueue: SuperAdminAlertQueue;
    }
}

export default fp(reportWorkerPlugin);