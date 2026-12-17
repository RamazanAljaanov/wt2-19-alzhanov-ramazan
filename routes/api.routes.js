import { Router } from 'express';
import { loadItem } from '../middlewares/load-item.js';

export function createApiRouter(itemsController, calculatorController, service) {
  const router = Router();
  const loadVacancy = loadItem(service);

  router.use((req, res, next) => {
    res.locals.responseFormat = 'json';
    next();
  });
  router.get('/vacancies', itemsController.list);
  router.get('/vacancies/:id', loadVacancy, itemsController.show);
  router.get('/calculate', calculatorController.calculateJson);

  return router;
}
