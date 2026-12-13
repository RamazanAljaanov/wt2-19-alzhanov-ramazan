import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_CONFIG } from '../config.js';
import { calculateSalary } from '../lib/calculator.js';
import { validateCalculationInput, validateHistoryLimit } from '../lib/validate.js';

test('calculates each deduction using configured rates and default deduction', () => {
  assert.deepEqual(calculateSalary({ grossSalary: 100000 }), {
    grossSalary: 100000,
    pension: 10000,
    medicalInsurance: 2000,
    standardDeduction: 0,
    taxableIncome: 88000,
    incomeTax: 8800,
    netSalary: 79200,
  });
});

test('applies configured standard deduction to taxable income only', () => {
  const config = { ...APP_CONFIG, standardDeduction: 50 };
  const result = calculateSalary({ grossSalary: 1000 }, config);

  assert.equal(result.taxableIncome, 830);
  assert.equal(result.incomeTax, 83);
  assert.equal(result.netSalary, 797);
});

test('clamps taxable income and income tax at zero', () => {
  const config = { ...APP_CONFIG, standardDeduction: 1000 };
  const result = calculateSalary({ grossSalary: 100 }, config);

  assert.equal(result.taxableIncome, 0);
  assert.equal(result.incomeTax, 0);
  assert.equal(result.netSalary, 88);
});

test('uses the standard deduction from config when no override is supplied', () => {
  const result = calculateSalary({ grossSalary: 1000 });

  assert.equal(result.standardDeduction, APP_CONFIG.standardDeduction);
  assert.equal(result.taxableIncome, 880);
  assert.equal(result.incomeTax, 88);
});

test('rounds output values only after using unrounded intermediate amounts', () => {
  const result = calculateSalary({ grossSalary: 0.17 });

  assert.equal(result.pension, 0.02);
  assert.equal(result.medicalInsurance, 0);
  assert.equal(result.taxableIncome, 0.15);
  assert.equal(result.incomeTax, 0.01);
  assert.equal(result.netSalary, 0.13);
});

test('requires a valid salary input object', () => {
  assert.throws(() => calculateSalary(100), TypeError);
  assert.throws(() => calculateSalary({ grossSalary: -1 }), RangeError);
});

test('returns valid values and no errors for a valid gross salary', () => {
  const result = validateCalculationInput({ grossSalary: '12.34' });

  assert.equal(result.ok, true);
  assert.deepEqual(result.values, { grossSalary: 12.34 });
  assert.equal(Object.keys(result.errors).length, 0);
});

test('strict salary parsing rejects exponent and extra-decimal notation', () => {
  for (const grossSalary of ['1e3', '1.234', '+1', ' 1']) {
    const result = validateCalculationInput({ grossSalary });
    assert.equal(result.ok, false, grossSalary);
    assert.ok(result.errors.grossSalary, grossSalary);
  }
});

test('collects an error for every invalid or unexpected supplied field', () => {
  const result = validateCalculationInput({
    grossSalary: '1.234',
    standardDeduction: '5',
    extra: 'value',
  });

  assert.equal(result.ok, false);
  assert.deepEqual({ ...result.values }, {});
  assert.deepEqual({ ...result.errors }, {
    standardDeduction: 'Standard deduction is configured in config.js and must not be submitted.',
    extra: 'Unexpected field.',
    grossSalary: 'Gross monthly salary must be a non-negative amount with up to two decimal places.',
  });
});

test('enforces amount boundaries and standard history limit defaults', () => {
  const maxInput = validateCalculationInput({ grossSalary: String(APP_CONFIG.maxAmount) });
  assert.equal(maxInput.ok, true);
  assert.equal(maxInput.values.grossSalary, APP_CONFIG.maxAmount);

  const overLimit = validateCalculationInput({ grossSalary: '10000000.01' });
  assert.equal(overLimit.ok, false);
  assert.match(overLimit.errors.grossSalary, /must not exceed/);

  assert.deepEqual(validateHistoryLimit({}).values, { limit: 20 });
  assert.equal(validateHistoryLimit({ limit: '100' }).ok, true);
  assert.equal(validateHistoryLimit({ limit: '101' }).ok, false);
});
