const calculatorForm = document.querySelector('[data-calculator-form]');
const salaryInput = document.querySelector('#gross-salary');

if (calculatorForm && salaryInput) {
  const amountPattern = /^\d{1,8}(?:\.\d{1,2})?$/;
  const maxAmount = Number(salaryInput.dataset.max);

  function validateSalaryInput() {
    const value = salaryInput.value;
    if (value === '' || !amountPattern.test(value)) {
      salaryInput.setCustomValidity('');
      return;
    }

    salaryInput.setCustomValidity(Number(value) <= maxAmount
      ? ''
      : `Gross monthly salary must not exceed ${maxAmount.toLocaleString()}.`);
  }

  salaryInput.addEventListener('input', validateSalaryInput);
  calculatorForm.addEventListener('submit', (event) => {
    validateSalaryInput();
    if (!calculatorForm.reportValidity()) event.preventDefault();
  });
}

const vacancyForm = document.querySelector('.vacancy-form');
const salaryFromInput = document.querySelector('#salaryFrom');
const salaryToInput = document.querySelector('#salaryTo');

if (vacancyForm && salaryFromInput && salaryToInput) {
  function validateSalaryRange() {
    const salaryFrom = Number(salaryFromInput.value);
    const salaryTo = Number(salaryToInput.value);
    salaryToInput.setCustomValidity(
      salaryFromInput.value && salaryToInput.value && salaryTo < salaryFrom
        ? 'Maximum salary must be greater than or equal to minimum salary.'
        : '',
    );
  }

  salaryFromInput.addEventListener('input', validateSalaryRange);
  salaryToInput.addEventListener('input', validateSalaryRange);
  vacancyForm.addEventListener('submit', validateSalaryRange);
}

for (const form of document.querySelectorAll('form[data-confirm]')) {
  form.addEventListener('submit', (event) => {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  });
}
