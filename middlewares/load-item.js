import { NotFoundError } from '../lib/errors.js';

export function loadItem(service) {
  return async function loadVacancy(req, res, next) {
    const item = await service.getById(req.params.id);
    if (!item) throw new NotFoundError();
    req.item = item;
    res.locals.item = item;
    next();
  };
}
