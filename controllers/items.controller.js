import { NotFoundError } from '../lib/errors.js';

function minimumDeadline() {
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return tomorrow.toISOString().slice(0, 10);
}

export function createItemsController(service) {
  return {
    async list(req, res) {
      if (res.locals.responseFormat === 'json') {
        const { items } = await service.list(req.query);
        res.json(items);
        return;
      }
      const { msg: message = null, ...query } = req.query;
      const { items, filters } = await service.list(query);
      res.render('items/list', { items, filters, message });
    },

    show(req, res) {
      if (res.locals.responseFormat === 'json') {
        res.json(req.item);
        return;
      }
      res.render('items/show', { item: req.item, message: req.query.msg ?? null });
    },

    newForm(req, res) {
      res.render('items/form', {
        title: 'Post a vacancy',
        item: null,
        values: {},
        errors: {},
        action: '/vacancies',
        minimumDeadline: minimumDeadline(),
      });
    },

    editForm(req, res) {
      res.render('items/form', {
        title: 'Edit vacancy',
        item: req.item,
        values: req.item,
        errors: {},
        action: `/vacancies/${encodeURIComponent(req.item.id)}`,
        minimumDeadline: minimumDeadline(),
      });
    },

    async create(req, res) {
      const item = await service.create(req.validatedData);
      if (res.locals.responseFormat === 'json') {
        res.status(201).json(item);
        return;
      }
      res.redirect(303, `/vacancies/${encodeURIComponent(item.id)}?msg=created`);
    },

    async update(req, res) {
      const item = await service.update(req.item.id, req.validatedData);
      if (!item) throw new NotFoundError();
      if (res.locals.responseFormat === 'json') {
        res.json(item);
        return;
      }
      res.redirect(303, `/vacancies/${encodeURIComponent(item.id)}?msg=updated`);
    },

    async remove(req, res) {
      const removed = await service.delete(req.item.id);
      if (!removed) throw new NotFoundError();
      if (res.locals.responseFormat === 'json') {
        res.status(204).end();
        return;
      }
      res.redirect(303, '/vacancies?msg=deleted');
    },
  };
}

