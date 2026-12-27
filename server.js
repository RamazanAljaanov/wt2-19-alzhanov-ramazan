import 'dotenv/config';
import app from './app.js';
import { closePool, pool } from './db/pool.js';

const PORT = Number(process.env.PORT) || 3000;

async function start() {
    await pool.query('SELECT 1');

const server = app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
});

    let shuttingDown = false;
    async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}, shutting down...`);

    const forceTimer = setTimeout(() => {
        server.closeAllConnections?.();
    }, 5000);
    forceTimer.unref();

    server.close(async () => {
    try {
        await closePool();
        console.log('PostgreSQL pool closed.');
        process.exit(0);
    } catch (err) {
        console.error('Error closing PostgreSQL pool:', err.message);
        process.exit(1);
    }
    });
}

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
    console.error('Failed to start server:', err.message);
    console.error('Check that Docker Postgres is running (`docker compose ps`) and DATABASE_URL in .env is correct.');
    process.exit(1);
});
