import fp from 'fastify-plugin';
import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ReportJobQueue } from '../infra/job/ReportJobQueue.js';
import { AuditLogQueue } from '../infra/job/AuditLogQueue.js';
import { SuperAdminAlertQueue } from '../infra/job/SuperAdminAlertQueue.js';
import { ReportWorker } from '../infra/job/ReportWorker.js';
import { AuditLogWorker } from '../infra/job/AuditLogWorker.js';
import { SuperAdminAlertWorker } from '../infra/job/SuperAdminAlertWorker.js';
import { CsvQueue } from '../infra/job/csv/CsvQueue.js';
import { CsvWorker } from '../infra/job/csv/CsvWorker.js';

const reportWorkerPlugin: FastifyPluginAsync = async (server: FastifyInstance) => {
    const reportJobQueue = new ReportJobQueue();
    const auditLogQueue = new AuditLogQueue();
    const superAdminAlertQueue = new SuperAdminAlertQueue();
    const csvQueue = new CsvQueue();

    const reportWorker = new ReportWorker();
    const auditLogWorker = new AuditLogWorker(auditLogQueue);
    const superAdminAlertWorker = new SuperAdminAlertWorker(superAdminAlertQueue);
    const csvWorker = new CsvWorker();

    server.decorate('reportJobQueue', reportJobQueue);
    server.decorate('auditLogQueue', auditLogQueue);
    server.decorate('superAdminAlertQueue', superAdminAlertQueue);
    server.decorate('csvQueue', csvQueue);
    server.log.info('BullMQ queues and workers started.');

    server.addHook('onClose', async (server: FastifyInstance) => {
        server.log.info('Flushing Redis buffers and closing BullMQ workers and queues.');
        
        await Promise.allSettled([
            auditLogQueue.flushRemainingOnShutdown(),
            superAdminAlertQueue.flushRemainingOnShutdown()
        ]);

        await Promise.allSettled([
            reportWorker.close(),
            auditLogWorker.close(),
            superAdminAlertWorker.close(),
            csvWorker.close()
        ]);

        await Promise.allSettled([
            server.reportJobQueue.close(),
            server.auditLogQueue.close(),
            server.superAdminAlertQueue.close(),
            server.csvQueue.close()
        ]);
    });
};

declare module 'fastify' {
    interface FastifyInstance {
        reportJobQueue: ReportJobQueue;
        auditLogQueue: AuditLogQueue;
        superAdminAlertQueue: SuperAdminAlertQueue;
        csvQueue: CsvQueue;
    }
}

export default fp(reportWorkerPlugin);