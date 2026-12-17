import { APP_CONFIG } from '../config.js';
import { calculateSalary } from '../lib/calculator.js';
import { validateCalculationInput } from '../lib/validate.js';

function renderCalculatorError(req, res, errors) {
  res.status(400).render('calculator', {
    input: { grossSalary: req.query.grossSalary ?? '' },
    result: null,
    errors,
    config: APP_CONFIG,
  });
}

export function calculatorPage(req, res) {
  if (Object.keys(req.query).length === 0) {
    res.render('calculator', {
      input: { grossSalary: '' },
      result: null,
      errors: {},
      config: APP_CONFIG,
    });
    return;
  }

  const validation = validateCalculationInput(req.query);
  if (!validation.ok) {
    renderCalculatorError(req, res, validation.errors);
    return;
  }

  res.render('calculator', {
    input: req.query,
    result: calculateSalary(validation.values),
    errors: {},
    config: APP_CONFIG,
  });
}

export function calculateJson(req, res) {
  const validation = validateCalculationInput(req.query);
  if (!validation.ok) {
    res.status(400).json({ error: 'ValidationError', details: validation.errors });
    return;
  }
  res.json({
    input: validation.values,
    result: calculateSalary(validation.values),
    calculatedAt: new Date().toISOString(),
  });
}
