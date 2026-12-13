import { APP_CONFIG } from '../config.js';

function roundAmount(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function calculateSalary(input, config = APP_CONFIG) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Salary input must be an object.');
  }

  const { grossSalary } = input;
  if (!Number.isFinite(grossSalary) || grossSalary < 0) {
    throw new RangeError('Gross salary must be a non-negative number.');
  }

  const pension = grossSalary * config.pensionRate / 100;
  const medicalInsurance = grossSalary * config.medicalInsuranceRate / 100;
  const standardDeduction = config.standardDeduction;
  const taxableIncome = Math.max(
    grossSalary - pension - medicalInsurance - standardDeduction,
    0,
  );
  const incomeTax = taxableIncome * config.incomeTaxRate / 100;
  const netSalary = grossSalary - pension - medicalInsurance - incomeTax;

  return {
    grossSalary: roundAmount(grossSalary),
    pension: roundAmount(pension),
    medicalInsurance: roundAmount(medicalInsurance),
    standardDeduction: roundAmount(standardDeduction),
    taxableIncome: roundAmount(taxableIncome),
    incomeTax: roundAmount(incomeTax),
    netSalary: roundAmount(netSalary),
  };
}
