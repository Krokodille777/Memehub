import { createApp } from './app.js';
import {env} from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { redis } from './lib/redis.js';



const app = createApp();

await redis.connect();

const server = app.listen(env.PORT, (error) => {
    if (error) {
        logger.fatal(error)
        process.exit(1);
    }
    else {
        logger.info("Server started to listen on port " + env.PORT)
    }
})

let shuttingDown = false;
function shutdown(signal: string){
    // Проверка в самом начале: второй вызов server.close() упал бы с ERR_SERVER_NOT_RUNNING
    if (shuttingDown) {
        logger.warn("Shutdown already in progress, ignoring signal: " + signal);
        return;
    }
    shuttingDown = true;

    logger.info("Received signal to terminate: " + signal);
    server.close(async (error) => {
        if (error) {
            logger.error(error);
            process.exit(1);
        }
        else {
            logger.info("Server closed successfully");
            try {
                await prisma.$disconnect();
                await redis.quit();
                logger.info("Database connection closed successfully");
                process.exit(0);
            } catch (dbError) {
                logger.error(dbError);
                process.exit(1);
            }
        }
    });
     setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
// Ошибку передаём первым аргументом — так pino сохранит сообщение и стек
process.on("uncaughtException", (error) => {
    logger.fatal(error, "Uncaught Exception");
    shutdown("uncaughtException");
    });
process.on("unhandledRejection", (reason) => {
    logger.fatal(reason, "Unhandled Rejection");
    shutdown("unhandledRejection");
    });