import 'dotenv/config';
import { buildServer } from './server.js';
import { appLogger } from './logger.js';
import { closeDatabases } from './data/initializeDatabases.js';

async function startServer() {
    const server = await buildServer();

    const host = String(server.config.HOST);
    const port = Number(server.config.PORT);

    await server.listen({ port, host });
    server.log.info(`Server Started at ${host}:${port}.`);

    let isShuttingDown = false;
    ['SIGINT', 'SIGTERM'].forEach((signal) => {
        process.on(signal, async () => {
            if(isShuttingDown) return;
            isShuttingDown = true;

            server.log.info({ signal }, `Received ${signal}, shutting down gracefully.`);
            try {
                await server.close();
                await closeDatabases(server);
                server.log.info('Server closed successfully.');
                process.exit(0);
            } catch(error) {
                server.log.error(error, 'Error during server shutdown.');
                process.exit(1);
            }
        });
    });
}

startServer().catch((error: unknown) => {
    appLogger.error({ error }, 'Failed to start server.');
    process.exit(1);
});