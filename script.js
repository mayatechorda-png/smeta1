const translations = {
  ru: {
    appTitle: 'Смета за 1 минуту',
    language: 'Язык',
    estimateNumber: 'Номер сметы',
    estimateDate: 'Дата сметы',
    providerDetails: 'Реквизиты исполнителя',
    clientDetails: 'Реквизиты клиента',
    lineItems: 'Позиции сметы',
    itemName: 'Наименование',
    chooseRoadService: 'Выбрать дорожную работу',
    roadEarthworks: 'Земляные работы и планировка',
    roadBase: 'Устройство щебёночного основания',
    roadPaving: 'Укладка асфальтобетона',
    roadCurbs: 'Установка бордюров',
    roadMarkings: 'Нанесение дорожной разметки',
    quantity: 'Количество',
    unitPrice: 'Цена за единицу',
    lineTotal: 'Сумма',
    action: 'Действие',
    addItem: 'Добавить позицию',
    removeItem: 'Удалить',
    discountRate: 'Скидка, %',
    vatRate: 'НДС, %',
    currency: 'Валюта',
    subtotal: 'Сумма',
    discount: 'Скидка',
    discountedTotal: 'Сумма со скидкой',
    vat: 'НДС',
    totalDue: 'Итого к оплате',
    comment: 'Комментарий',
    commentPlaceholder: 'Сроки, условия оплаты',
    preparerName: 'ФИО исполнителя сметы',
    signature: 'Подпись ____',
    savePdf: 'Сохранить PDF',
    copyEstimate: 'Скопировать для WhatsApp',
    newEstimate: 'Новая смета',
    draftError: 'Не удалось сохранить черновик в этом браузере.',
    copyManually: 'Скопируйте текст сметы вручную',
    copied: 'Скопировано ✓',
    confirmNewEstimate: 'Создать новую смету? Текущий черновик будет очищен.',
    estimateTitle: (number, date) => `Смета № ${number} от ${date}`,
    unnamedItem: 'Без наименования',
    unit: 'шт'
  },
  en: {
    appTitle: 'Estimate in 1 Minute',
    language: 'Language',
    estimateNumber: 'Estimate number',
    estimateDate: 'Estimate date',
    providerDetails: 'Contractor details',
    clientDetails: 'Client details',
    lineItems: 'Estimate line items',
    itemName: 'Item name',
    chooseRoadService: 'Choose a roadwork service',
    roadEarthworks: 'Earthworks and grading',
    roadBase: 'Crushed stone base construction',
    roadPaving: 'Asphalt paving',
    roadCurbs: 'Curb installation',
    roadMarkings: 'Road marking application',
    quantity: 'Quantity',
    unitPrice: 'Unit price',
    lineTotal: 'Amount',
    action: 'Action',
    addItem: 'Add item',
    removeItem: 'Remove',
    discountRate: 'Discount, %',
    vatRate: 'VAT, %',
    currency: 'Currency',
    subtotal: 'Subtotal',
    discount: 'Discount',
    discountedTotal: 'Subtotal after discount',
    vat: 'VAT',
    totalDue: 'Total due',
    comment: 'Comment',
    commentPlaceholder: 'Timeline, payment terms',
    preparerName: 'Preparer’s full name',
    signature: 'Signature ____',
    savePdf: 'Save PDF',
    copyEstimate: 'Copy for WhatsApp',
    newEstimate: 'New estimate',
    draftError: 'Could not save the draft in this browser.',
    copyManually: 'Copy the estimate text manually',
    copied: 'Copied ✓',
    confirmNewEstimate: 'Start a new estimate? This will clear the current draft.',
    estimateTitle: (number, date) => `Estimate No. ${number} dated ${date}`,
    unnamedItem: 'Unnamed item',
    unit: 'pcs'
  }
};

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
const totalInWordsOutput = document.querySelector('#total-in-words');
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const preciseNumberFormat = new Intl.NumberFormat('ru-RU', { maximumSignificantDigits: 21 });
const estimateNumber = document.querySelector('#estimate-number');
const estimateDate = document.querySelector('#estimate-date');
const preparerName = document.querySelector('#preparer-name');
const documentFields = [
  estimateNumber, estimateDate, document.querySelector('#provider-details'),
  document.querySelector('#client-details'), document.querySelector('#comment'), preparerName
];
const draftFields = [...documentFields, discountInput, vatInput, currencyInput];
const draftKey = 'smeta-draft';
const languageKey = 'smeta-language';
const languageInput = document.querySelector('#language');
const draftError = document.querySelector('#draft-error');
const copyStatus = document.querySelector('#copy-status');
const copyFallback = document.querySelector('#copy-fallback');
const shareText = document.querySelector('#share-text');
const smallNumbers = [
  '', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять',
  'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать',
  'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'
];
const tens = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
const hundreds = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
const numberScales = [
  { divisor: 1_000_000, forms: ['миллион', 'миллиона', 'миллионов'] },
  { divisor: 1_000, forms: ['тысяча', 'тысячи', 'тысяч'] }
];
let copyNoticeTimer;
let copyAttempt = 0;
let strings = translations.ru;

function translateElements(root) {
  for (const element of root.querySelectorAll('[data-text]')) {
    element.textContent = strings[element.dataset.text];
  }
  for (const element of root.querySelectorAll('[data-label]')) {
    element.setAttribute('aria-label', strings[element.dataset.label]);
  }
  for (const element of root.querySelectorAll('[data-placeholder]')) {
    element.placeholder = strings[element.dataset.placeholder];
  }
}

function fillRoadServiceName(nameInput, roadService) {
  const option = roadService.selectedOptions[0];
  if (option?.value) nameInput.value = option.textContent;
}

function applyLanguage(language) {
  const selected = language === 'en' ? 'en' : 'ru';
  strings = translations[selected];
  languageInput.value = selected;
  document.documentElement.lang = selected;
  translateElements(document);
  for (const row of items.rows) {
    fillRoadServiceName(row.querySelector('.name'), row.querySelector('.road-service'));
  }
  if (copyStatus.textContent) copyStatus.textContent = strings.copied;
  if (!copyFallback.hidden) shareText.value = buildShareText();
}

function readLanguage() {
  try {
    return localStorage.getItem(languageKey);
  } catch {
    return null;
  }
}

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

function tripletInWords(number, feminine = false) {
  const lastTwo = number % 100;
  const ones = lastTwo % 10;
  const unit = lastTwo < 20 ? lastTwo : ones;
  const unitWord = feminine && unit <= 2 ? ['', 'одна', 'две'][unit] : smallNumbers[unit];
  return [hundreds[Math.floor(number / 100)], tens[Math.floor(lastTwo / 10)], unitWord].filter(Boolean);
}

function scaleForm(number, forms) {
  const lastTwo = number % 100;
  const ones = number % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return forms[2];
  if (ones === 1) return forms[0];
  return ones >= 2 && ones <= 4 ? forms[1] : forms[2];
}

function formatTengeInWords(amount) {
  const absolute = Math.abs(amount);
  if (!Number.isInteger(absolute) || absolute === 0 || absolute > 999_999_999) return '';

  const words = amount < 0 ? ['минус'] : [];
  for (const { divisor, forms } of numberScales) {
    const group = Math.floor(absolute / divisor) % 1000;
    if (group) words.push(...tripletInWords(group, divisor === 1_000), scaleForm(group, forms));
  }
  words.push(...tripletInWords(absolute % 1000), 'тенге');
  const text = words.join(' ');
  return text[0].toUpperCase() + text.slice(1);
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

  const totalInWords = currencyInput.value === '₸' ? formatTengeInWords(total) : '';
  totalInWordsOutput.textContent = totalInWords;
  totalInWordsOutput.parentElement.hidden = !totalInWords;
}

function addItem(values = {}) {
  const row = itemTemplate.content.firstElementChild.cloneNode(true);
  translateElements(row);
  for (const input of row.querySelectorAll('input')) {
    if (typeof values[input.name] === 'string') input.value = values[input.name];
  }
  const nameInput = row.querySelector('.name');
  const roadService = row.querySelector('.road-service');
  if (typeof values.roadService === 'string') {
    roadService.value = values.roadService;
  } else if (nameInput.value) {
    // Older drafts stored the display name alone.
    const preset = Array.from(roadService.options).find(option => option.value &&
      Object.values(translations).some(messages => messages[option.dataset.text] === nameInput.value));
    roadService.value = preset?.value ?? '';
  }
  fillRoadServiceName(nameInput, roadService);

  roadService.addEventListener('change', () => {
    fillRoadServiceName(nameInput, roadService);
    updateDraft();
  });
  nameInput.addEventListener('input', () => { roadService.value = ''; });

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
  return strings.estimateTitle(number || '—', date || '—');
}

function preparePrint() {
  document.querySelector('#print-title').textContent = estimateTitle();

  for (const [input, output, label] of [
    ['#provider-details', '#print-provider', strings.providerDetails],
    ['#client-details', '#print-client', strings.clientDetails]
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

  const printPreparer = document.querySelector('#print-preparer-name');
  printPreparer.textContent = preparerName.value.trim();
  printPreparer.parentElement.hidden = !printPreparer.textContent;

  for (const input of items.querySelectorAll('input')) {
    input.nextElementSibling.textContent = input.value;
  }
}

function saveDraft() {
  const fields = Object.fromEntries(draftFields.map(field => [field.id, field.value]));
  const rows = Array.from(items.rows, row => {
    const values = Object.fromEntries(Array.from(row.querySelectorAll('input'), input => [input.name, input.value]));
    return { ...values, roadService: row.querySelector('.road-service').value };
  });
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
  if (!window.confirm(strings.confirmNewEstimate)) return;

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
    const name = row.querySelector('.name').value.trim() || strings.unnamedItem;
    const quantity = formatNumber(finiteOrZero(row.querySelector('.quantity').valueAsNumber), preciseNumberFormat);
    const price = formatMoney(finiteOrZero(row.querySelector('.price').valueAsNumber), preciseNumberFormat);
    const sum = row.querySelector('.line-total').textContent;
    lines.push(`• ${name} — ${quantity} ${strings.unit} × ${price} = ${sum}`);
  }
  if (!discountOutput.parentElement.hidden) lines.push(`${strings.discount}: ${discountOutput.textContent}`);
  if (!vatOutput.parentElement.hidden) lines.push(`${strings.vat}: ${vatOutput.textContent}`);
  lines.push(`${strings.totalDue}: ${totalOutput.textContent}`);
  if (!totalInWordsOutput.parentElement.hidden) lines.push(`Сумма прописью: ${totalInWordsOutput.textContent}`);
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
    copyStatus.textContent = strings.copied;
    copyNoticeTimer = window.setTimeout(() => { copyStatus.textContent = ''; }, 2000);
  } else {
    shareText.value = buildShareText();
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
languageInput.addEventListener('change', () => {
  applyLanguage(languageInput.value);
  try {
    localStorage.setItem(languageKey, languageInput.value);
  } catch {
    // The selected language remains active for this visit when storage is unavailable.
  }
});

applyLanguage(readLanguage());
setCurrentDate();
if (!restoreDraft()) addItem();
recalculate();
