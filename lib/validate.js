import { APP_CONFIG } from '../config.js';

const AMOUNT_PATTERN = /^\d{1,8}(?:\.\d{1,2})?$/;

function createResult(values, errors) {
  return {
    ok: Object.keys(errors).length === 0,
    values,
    errors,
  };
}

function addError(errors, field, message) {
  Object.defineProperty(errors, field, {
    configurable: true,
    enumerable: true,
    value: message,
    writable: true,
  });
}

function singleAmount(value, fieldName) {
  if (Array.isArray(value)) {
    throw new Error('Provide exactly one value.');
  }
  if (typeof value !== 'string' || !AMOUNT_PATTERN.test(value)) {
    throw new Error(`${fieldName} must be a non-negative amount with up to two decimal places.`);
  }

  const amount = Number(value);
  if (!Number.isFinite(amount) || amount > APP_CONFIG.maxAmount) {
    throw new Error(`${fieldName} must not exceed ${APP_CONFIG.maxAmount.toLocaleString('en-US')}.`);
  }
  return Math.round(amount * 100) / 100;
}

export function validateCalculationInput(fields) {
  const values = {};
  const errors = Object.create(null);

  for (const field of Object.keys(fields)) {
    if (field === 'grossSalary') continue;
    const message = field === 'standardDeduction'
      ? 'Standard deduction is configured in config.js and must not be submitted.'
      : 'Unexpected field.';
    addError(errors, field, message);
  }

  if (!Object.hasOwn(fields, 'grossSalary')) {
    addError(errors, 'grossSalary', 'Gross monthly salary is required.');
  } else {
    try {
      values.grossSalary = singleAmount(fields.grossSalary, 'Gross monthly salary');
    } catch (error) {
      addError(errors, 'grossSalary', error.message);
    }
  }

  return createResult(values, errors);
}

export function validateHistoryLimit(fields) {
  const values = {};
  const errors = Object.create(null);

  for (const field of Object.keys(fields)) {
    if (field !== 'limit') addError(errors, field, 'Unexpected field.');
  }

  const value = fields.limit;
  if (value === undefined) {
    values.limit = 20;
  } else if (Array.isArray(value)) {
    addError(errors, 'limit', 'Provide exactly one limit value.');
  } else if (!/^\d+$/.test(value)) {
    addError(errors, 'limit', 'History limit must be an integer from 1 to 100.');
  } else {
    const limit = Number(value);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      addError(errors, 'limit', 'History limit must be an integer from 1 to 100.');
    } else {
      values.limit = limit;
    }
  }

  return createResult(values, errors);
}
