import { mapDbError } from '../lib/errors.js';

function requestFormat(req) {
  return req.path === '/api' || req.path.startsWith('/api/');
}

function formAction(req) {
  return /^\/vacancies(?:\/[^/]+)?$/.test(req.path);
}

function minimumDeadline() {
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return tomorrow.toISOString().slice(0, 10);
}

export function createErrorHandler(logError = (error) => console.error(error)) {
  return function errorHandler(err, req, res, next) {
    if (res.headersSent) {
      next(err);
      return;
    }

    const activeError = mapDbError(err) ?? err;

    const candidateStatus = activeError.statusCode ?? activeError.status
      ?? (['DomainValidationError', 'ValidationError'].includes(activeError.name) ? 400 : undefined);
    const statusCode = [400, 404, 409, 413, 415, 502, 504].includes(candidateStatus)
      ? candidateStatus
      : 500;
    const message = statusCode === 500 ? 'Internal server error.' : activeError.message;
    if (statusCode >= 500) logError(err.stack ?? err);

    if (requestFormat(req)) {
      const error = activeError.name === 'NotFoundError'
        ? 'NotFound'
        : activeError.name === 'ConflictError'
          ? 'Conflict'
          : activeError.name === 'BadGatewayError'
            ? 'BadGateway'
            : activeError.name === 'GatewayTimeoutError'
              ? 'GatewayTimeout'
              : 'RequestError';
      res.status(statusCode).json({
        error,
        message,
        ...(activeError.details ? { details: activeError.details } : {}),
      });
      return;
    }

    if ([400, 409].includes(statusCode) && req.method === 'POST' && formAction(req)) {
      const editing = Boolean(req.item);
      res.status(statusCode).render('items/form', {
        title: editing ? 'Edit vacancy' : 'Post a vacancy',
        item: req.item ?? null,
        values: { ...req.body, ...(req.validatedData ?? {}) },
        errors: statusCode === 409
          ? { ...(activeError.details ?? {}), form: message }
          : activeError.details ?? { form: message },
        action: req.path,
        minimumDeadline: minimumDeadline(),
      });
      return;
    }

    res.status(statusCode).render('error', {
      statusCode,
      message,
      details: activeError.details ?? {},
    });
  };
}
