function invalidValue(field, expected) {
  return `${field} ${expected}.`;
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validateField(field, rule, rawValue) {
  const isMissing = rawValue === undefined || rawValue === null
    || (typeof rawValue === 'string' && rawValue.trim() === '');
  if (isMissing) {
    return rule.required ? { error: invalidValue(field, 'is required') } : { omitted: true };
  }

  if (rule.type === 'string') {
    if (typeof rawValue !== 'string') return { error: invalidValue(field, 'must be a string') };
    const value = rawValue.trim();
    if (rule.min !== undefined && value.length < rule.min) {
      return { error: invalidValue(field, `must contain at least ${rule.min} characters`) };
    }
    if (rule.max !== undefined && value.length > rule.max) {
      return { error: invalidValue(field, `must contain at most ${rule.max} characters`) };
    }
    return { value };
  }

  if (rule.type === 'number' || rule.type === 'integer') {
    if (typeof rawValue !== 'string' || rawValue.trim() === '') {
      return { error: invalidValue(field, 'must be a number') };
    }
    const value = Number(rawValue);
    if (!Number.isFinite(value)) return { error: invalidValue(field, 'must be a number') };
    if (rule.type === 'integer' && !Number.isInteger(value)) {
      return { error: invalidValue(field, 'must be an integer') };
    }
    if (rule.min !== undefined && value < rule.min) {
      return { error: invalidValue(field, `must be at least ${rule.min}`) };
    }
    if (rule.max !== undefined && value > rule.max) {
      return { error: invalidValue(field, `must be at most ${rule.max}`) };
    }
    return { value };
  }

  if (rule.type === 'date') {
    if (typeof rawValue !== 'string' || !isValidDate(rawValue)) {
      return { error: invalidValue(field, 'must be a valid date in YYYY-MM-DD format') };
    }
    if (rule.future && rawValue <= new Date().toISOString().slice(0, 10)) {
      return { error: invalidValue(field, 'must be a future date') };
    }
    if (rule.min !== undefined && rawValue < rule.min) {
      return { error: invalidValue(field, `must be on or after ${rule.min}`) };
    }
    if (rule.max !== undefined && rawValue > rule.max) {
      return { error: invalidValue(field, `must be on or before ${rule.max}`) };
    }
    return { value: rawValue };
  }

  if (rule.type === 'enum') {
    const values = rule.values ?? rule.enum ?? [];
    if (typeof rawValue !== 'string' || !values.includes(rawValue)) {
      return { error: invalidValue(field, `must be one of: ${values.join(', ')}`) };
    }
    return { value: rawValue };
  }

  if (rule.type === 'boolean') {
    if (rawValue === 'true') return { value: true };
    if (rawValue === 'false') return { value: false };
    return { error: invalidValue(field, 'must be true or false') };
  }

  return { error: invalidValue(field, 'has an unsupported validation type') };
}

export function validate(schema) {
  return function validateRequest(req, res, next) {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const values = {};
    const errors = Object.create(null);

    for (const field of Object.keys(body)) {
      if (!Object.hasOwn(schema, field)) errors[field] = 'Unexpected field.';
    }

    for (const [field, rule] of Object.entries(schema)) {
      const result = validateField(field, rule, body[field]);
      if (result.error) {
        errors[field] = result.error;
      } else if (!result.omitted) {
        values[field] = result.value;
      }
    }

    if (Object.keys(errors).length > 0) {
      const error = new Error('Please correct the highlighted fields.');
      error.name = 'ValidationError';
      error.statusCode = 400;
      error.details = errors;
      next(error);
      return;
    }

    req.validatedData = values;
    next();
  };
}
