const items = document.querySelector('#items');
const itemTemplate = document.querySelector('#item-template');
const addItemButton = document.querySelector('#add-item');
const discountInput = document.querySelector('#discount');
const vatInput = document.querySelector('#vat');
const currencyInput = document.querySelector('#currency');
const subtotalOutput = document.querySelector('#subtotal');
const discountOutput = document.querySelector('#discount-amount');
const discountedOutput = document.querySelector('#discounted-total');
const vatOutput = document.querySelector('#vat-amount');
const totalOutput = document.querySelector('#total');
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const estimateDate = document.querySelector('#estimate-date');

function finiteOrZero(value) {
  return Number.isFinite(value) ? value : 0;
}

function roundAmount(value) {
  return Math.round(finiteOrZero(value)) || 0;
}

function formatMoney(amount) {
  const number = numberFormat.format(amount).replace(/\u00a0/g, ' ');
  return `${number} ${currencyInput.value}`;
}

function showOptionalAmount(output, amount) {
  output.textContent = formatMoney(amount);
  output.parentElement.hidden = amount === 0;
}

function recalculate() {
  let subtotal = 0;
  for (const row of items.rows) {
    const quantity = finiteOrZero(row.querySelector('.quantity').valueAsNumber);
    const price = finiteOrZero(row.querySelector('.price').valueAsNumber);
    const amount = roundAmount(quantity * price);
    row.querySelector('.line-total').textContent = formatMoney(amount);
    subtotal += amount;
  }

  subtotal = finiteOrZero(subtotal);
  const discountRate = finiteOrZero(discountInput.valueAsNumber) / 100;
  const vatRate = finiteOrZero(vatInput.valueAsNumber) / 100;
  const discount = roundAmount(subtotal * discountRate);
  const discounted = finiteOrZero(subtotal - discount);
  const vat = roundAmount(discounted * vatRate);
  const total = finiteOrZero(discounted + vat);

  subtotalOutput.textContent = formatMoney(subtotal);
  showOptionalAmount(discountOutput, discount);
  showOptionalAmount(discountedOutput, discounted);
  showOptionalAmount(vatOutput, vat);
  totalOutput.textContent = formatMoney(total);
}

function addItem() {
  const row = itemTemplate.content.firstElementChild.cloneNode(true);
  row.querySelector('button').addEventListener('click', () => {
    const nextRow = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    recalculate();
    (nextRow ? nextRow.querySelector('.name') : addItemButton).focus();
  });
  items.append(row);
  recalculate();
  return row;
}

function preparePrint() {
  const number = document.querySelector('#estimate-number').value.trim();
  const date = estimateDate.value.split('-').reverse().join('.');
  document.querySelector('#print-title').textContent = `Смета № ${number || '—'} от ${date || '—'}`;

  for (const [input, output, label] of [
    ['#provider-details', '#print-provider', 'Реквизиты исполнителя'],
    ['#client-details', '#print-client', 'Реквизиты клиента']
  ]) {
    const value = document.querySelector(input).value.trim();
    const paragraph = document.querySelector(output);
    paragraph.hidden = !value;
    paragraph.textContent = value ? `${label}:\n${value}` : '';
  }

  const comment = document.querySelector('#comment').value.trim();
  const printComment = document.querySelector('#print-comment');
  printComment.hidden = !comment;
  printComment.querySelector('p').textContent = comment;

  for (const input of items.querySelectorAll('input')) {
    input.nextElementSibling.textContent = input.value;
  }
}

items.addEventListener('input', recalculate);
discountInput.addEventListener('input', recalculate);
vatInput.addEventListener('input', recalculate);
currencyInput.addEventListener('change', recalculate);
addItemButton.addEventListener('click', () => addItem().querySelector('.name').focus());
document.querySelector('#print').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', preparePrint);

const today = new Date();
const month = String(today.getMonth() + 1).padStart(2, '0');
const day = String(today.getDate()).padStart(2, '0');
estimateDate.value = `${today.getFullYear()}-${month}-${day}`;

addItem();
