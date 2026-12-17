import express from 'express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateJson } from './controllers/calculator.controller.js';
import { createItemsController } from './controllers/items.controller.js';
import { createItemsRepository } from './models/items.repository.js';
import { createItemsService } from './services/items.service.js';
import { createLogger } from './middlewares/logger.js';
import { createErrorHandler } from './middlewares/error-handler.js';
import { notFound } from './middlewares/not-found.js';
import pagesRouter from './routes/pages.routes.js';
import calculatorRouter from './routes/calculator.routes.js';
import { createItemsRouter } from './routes/items.routes.js';
import { createApiRouter } from './routes/api.routes.js';

const ROOT = dirname(fileURLToPath(import.meta.url));

export function createApp({
  repository = createItemsRepository(),
  logger,
  errorLogger,
} = {}) {
  const app = express();
  const service = createItemsService(repository);
  const itemsController = createItemsController(service);
  const calculatorController = { calculateJson };

  app.disable('x-powered-by');
  app.set('views', join(ROOT, 'views'));
  app.set('view engine', 'ejs');

  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.use(express.json({ limit: '10kb' }));
  app.use(express.static(join(ROOT, 'public'), { index: false }));
  app.use(createLogger(logger));
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(pagesRouter);
  app.use(calculatorRouter);
  app.use('/vacancies', createItemsRouter(itemsController, service));
  app.use('/api', createApiRouter(itemsController, calculatorController, service));
  app.use(notFound);
  app.use(createErrorHandler(errorLogger));

  return app;
}

const app = createApp();

export default app;
