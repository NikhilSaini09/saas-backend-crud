import fp from 'fastify-plugin';
import { FastifyInstance } from 'fastify';
import { FastifyAdapter } from '@bull-board/fastify';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';

// Bull Board: http://localhost:4000/admin/queues/queue/REPORT
export const bullBoardPlugin = async (server: FastifyInstance) => {
    const serverAdapter = new FastifyAdapter();
    const reportQueue = server.reportJobQueue.getQueue();
    const auditLogQueue = server.auditLogQueue.getQueue();
    const superAdminAlertQueue = server.superAdminAlertQueue.getQueue();
    const csvQueue = server.csvQueue.getQueue();

    createBullBoard({
        queues: [
            new BullMQAdapter(reportQueue),
            new BullMQAdapter(auditLogQueue),
            new BullMQAdapter(superAdminAlertQueue),
            new BullMQAdapter(csvQueue)
        ],
        serverAdapter
    });

    serverAdapter.setBasePath('/admin/queues');
    await server.register(serverAdapter.registerPlugin(), {
        prefix: '/admin/queues'
    });
};

export default fp(bullBoardPlugin);