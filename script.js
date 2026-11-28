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
const preciseNumberFormat = new Intl.NumberFormat('ru-RU', { maximumSignificantDigits: 21 });
const estimateNumber = document.querySelector('#estimate-number');
const estimateDate = document.querySelector('#estimate-date');
const documentFields = [
  estimateNumber, estimateDate, document.querySelector('#provider-details'),
  document.querySelector('#client-details'), document.querySelector('#comment')
];
const draftFields = [...documentFields, discountInput, vatInput, currencyInput];
const draftKey = 'smeta-draft';
const draftError = document.querySelector('#draft-error');
const copyStatus = document.querySelector('#copy-status');
const copyFallback = document.querySelector('#copy-fallback');
const shareText = document.querySelector('#share-text');
let copyNoticeTimer;
let copyAttempt = 0;

function finiteOrZero(value) {
  return Number.isFinite(value) ? value : 0;
}

function roundAmount(value) {
  return Math.round(finiteOrZero(value)) || 0;
}

function formatNumber(value, formatter) {
  return formatter.format(value).replace(/[\u00a0\u202f]/g, ' ');
}

function formatMoney(amount, formatter = numberFormat) {
  return `${formatNumber(amount, formatter)} ${currencyInput.value}`;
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

function addItem(values = {}) {
  const row = itemTemplate.content.firstElementChild.cloneNode(true);
  for (const input of row.querySelectorAll('input')) {
    if (typeof values[input.name] === 'string') input.value = values[input.name];
  }
  row.querySelector('button').addEventListener('click', () => {
    const nextRow = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    updateDraft();
    (nextRow ? nextRow.querySelector('.name') : addItemButton).focus();
  });
  items.append(row);
  return row;
}

function estimateTitle() {
  const number = estimateNumber.value.trim();
  const date = estimateDate.value.split('-').reverse().join('.');
  return `Смета № ${number || '—'} от ${date || '—'}`;
}

function preparePrint() {
  document.querySelector('#print-title').textContent = estimateTitle();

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

function saveDraft() {
  const fields = Object.fromEntries(draftFields.map(field => [field.id, field.value]));
  const rows = Array.from(items.rows, row => Object.fromEntries(
    Array.from(row.querySelectorAll('input'), input => [input.name, input.value])
  ));
  try {
    localStorage.setItem(draftKey, JSON.stringify({ fields, rows }));
    draftError.hidden = true;
  } catch {
    draftError.hidden = false;
  }
}

function updateDraft() {
  recalculate();
  saveDraft();
}

function restoreDraft() {
  let draft;
  try {
    draft = JSON.parse(localStorage.getItem(draftKey));
  } catch {
    return false;
  }
  if (!draft?.fields || !Array.isArray(draft.rows)) return false;

  for (const field of draftFields) {
    const value = draft.fields[field.id];
    if (typeof value !== 'string') continue;
    if (field === currencyInput && !Array.from(field.options).some(option => option.value === value)) continue;
    field.value = value;
  }
  for (const row of draft.rows) {
    if (row && typeof row === 'object') addItem(row);
  }
  return true;
}

function setCurrentDate() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  estimateDate.value = `${today.getFullYear()}-${month}-${day}`;
}

function newEstimate() {
  if (!window.confirm('Создать новую смету? Текущий черновик будет очищен.')) return;

  const numberParts = estimateNumber.value.trim().match(/^(.*?)(\d+)$/);
  if (numberParts) {
    const [, prefix, digits] = numberParts;
    const nextNumber = String(BigInt(digits) + 1n).padStart(digits.length, '0');
    estimateNumber.value = prefix + nextNumber;
  } else {
    estimateNumber.value = '1';
  }
  setCurrentDate();
  for (const field of draftFields) {
    if (field !== estimateNumber && field !== estimateDate && field !== currencyInput) {
      field.value = field.defaultValue;
    }
  }
  currencyInput.selectedIndex = 0;
  items.replaceChildren();
  addItem();
  copyAttempt += 1;
  clearCopyFeedback();
  updateDraft();
  estimateNumber.focus();
}

function buildShareText() {
  const lines = [estimateTitle(), ''];
  for (const row of items.rows) {
    const name = row.querySelector('.name').value.trim() || 'Без наименования';
    const quantity = formatNumber(finiteOrZero(row.querySelector('.quantity').valueAsNumber), preciseNumberFormat);
    const price = formatMoney(finiteOrZero(row.querySelector('.price').valueAsNumber), preciseNumberFormat);
    const sum = row.querySelector('.line-total').textContent;
    lines.push(`• ${name} — ${quantity} шт × ${price} = ${sum}`);
  }
  if (!discountOutput.parentElement.hidden) lines.push(`Скидка: ${discountOutput.textContent}`);
  if (!vatOutput.parentElement.hidden) lines.push(`НДС: ${vatOutput.textContent}`);
  lines.push(`Итого к оплате: ${totalOutput.textContent}`);
  return lines.join('\n');
}

function clearCopyFeedback() {
  window.clearTimeout(copyNoticeTimer);
  copyStatus.textContent = '';
  copyFallback.hidden = true;
  shareText.value = '';
}

async function copyEstimate() {
  const attempt = ++copyAttempt;
  clearCopyFeedback();
  const text = buildShareText();
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch {
    // Some browsers disallow clipboard writes when the app is opened as a local file.
  }
  if (attempt !== copyAttempt) return;

  if (copied) {
    copyStatus.textContent = 'Скопировано ✓';
    copyNoticeTimer = window.setTimeout(() => { copyStatus.textContent = ''; }, 2000);
  } else {
    shareText.value = text;
    copyFallback.hidden = false;
    shareText.focus();
    shareText.select();
  }
}

for (const field of documentFields) field.addEventListener('input', saveDraft);
items.addEventListener('input', updateDraft);
discountInput.addEventListener('input', updateDraft);
vatInput.addEventListener('input', updateDraft);
currencyInput.addEventListener('change', updateDraft);
addItemButton.addEventListener('click', () => {
  const row = addItem();
  updateDraft();
  row.querySelector('.name').focus();
});
document.querySelector('#new-estimate').addEventListener('click', newEstimate);
document.querySelector('#copy-estimate').addEventListener('click', copyEstimate);
document.querySelector('#print').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', preparePrint);

setCurrentDate();
if (!restoreDraft()) addItem();
recalculate();
