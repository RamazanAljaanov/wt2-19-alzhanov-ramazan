const form = document.querySelector('form[action="/calculate"]');
const salaryInput = document.querySelector('#gross-salary');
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
form.addEventListener('submit', (event) => {
  validateSalaryInput();
  if (!form.reportValidity()) event.preventDefault();
});
