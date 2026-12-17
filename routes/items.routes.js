import { Router } from 'express';
import { VACANCY_SCHEMA } from '../services/items.service.js';
import { loadItem } from '../middlewares/load-item.js';
import { validate } from '../middlewares/validate.js';

export function createItemsRouter(controller, service) {
  const router = Router();
  const loadVacancy = loadItem(service);

  router.get('/', controller.list);
  router.get('/new', controller.newForm);
  router.post('/', validate(VACANCY_SCHEMA), controller.create);
  router.get('/:id/edit', loadVacancy, controller.editForm);
  router.post('/:id', loadVacancy, validate(VACANCY_SCHEMA), controller.update);
  router.post('/:id/delete', loadVacancy, controller.remove);
  router.get('/:id', loadVacancy, controller.show);

  return router;
}
