// Interface helpers shared by every page: the shell (nav, date), the month control, one table renderer,
// dialogs, toasts and the CSV download. Pages compose these; they never rebuild the chrome.

import { addMonths, getCurrentMonth, getDatabase, setCurrentMonth } from './store.js';
import { monthName, money, shortDate } from './format.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Tiny element factory: h('td', { class: 'amount' }, '$12.00'). */
export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style') node.setAttribute('style', value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function filled(node, ...children) {
  clear(node);
  node.append(...children.filter(Boolean));
  return node;
}

/** Mark the current page in the nav, print today's date. Returns the month the page should show. */
export function initShell(page) {
  const db = getDatabase();
  for (const link of $$('.nav a')) {
    if (link.dataset.nav === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const slot of $$('[data-today]')) slot.textContent = shortDate(db.household.today);
  return getCurrentMonth();
}

/** The ‹ October 2026 › control. Calls back with the newly chosen month key. */
export function mountMonthBar(month, onShift) {
  const bar = $('[data-monthbar]');
  if (!bar) return;
  const step = (delta) => {
    const next = addMonths(month, delta);
    setCurrentMonth(next);
    onShift(next);
  };
  filled(
    bar,
    h('button', { type: 'button', 'aria-label': 'Previous month', onclick: () => step(-1) }, '‹'),
    h('span', { class: 'monthbar__label' }, monthName(month)),
    h('button', { type: 'button', 'aria-label': 'Next month', onclick: () => step(1) }, '›'),
  );
}

/**
 * Render a table from column definitions: { label, align, render(row), labelCell }.
 * Cells carry data-label so the phone layout can turn the row into label/value blocks.
 */
export function renderTable(mount, columns, rows, options = {}) {
  const { footer = null, empty = 'Nothing here yet.', tableClass = '' } = options;
  if (!rows.length) {
    filled(mount, h('p', { class: 'empty' }, empty));
    return;
  }
  const headRow = h('tr', {}, ...columns.map((column) =>
    h('th', { class: column.align === 'right' ? 'is-right' : '' }, column.label)));
  const body = h('tbody', {}, ...rows.map((row) => h('tr', {},
    ...columns.map((column) => h('td', {
      class: column.align === 'right' ? 'is-right' : '',
      'data-label': column.label,
    }, column.render(row))))));
  const table = h('table', { class: `table table--stack ${tableClass}`.trim() }, h('thead', {}, headRow), body);
  if (footer) table.append(footer);
  filled(mount, table);
}

/** A dialog with a small form; resolves true when submitted. */
export function formDialog({ title, subtitle, fields, submitLabel = 'Save', onSubmit }) {
  const dialog = h('dialog', { class: 'sheet' });
  const form = h('form', { method: 'dialog' });
  const body = h('div', { class: 'sheet__body' });
  for (const field of fields) {
    const id = `f-${field.name}`;
    let control;
    if (field.type === 'select') {
      control = h('select', { id, name: field.name, required: field.required !== false },
        ...field.options.map((option) => h('option', {
          value: option.value,
          selected: String(option.value) === String(field.value),
        }, option.label)));
    } else if (field.type === 'textarea') {
      control = h('textarea', { id, name: field.name, rows: 2, placeholder: field.placeholder || '' }, field.value || '');
    } else {
      control = h('input', {
        id,
        name: field.name,
        type: field.type || 'text',
        value: field.value ?? '',
        step: field.step || null,
        min: field.min ?? null,
        placeholder: field.placeholder || '',
        required: field.required !== false,
        autocomplete: 'off',
      });
    }
    body.append(h('div', { class: `field ${field.span2 ? 'field--span2' : ''}`.trim() },
      h('label', { for: id }, field.label), control));
  }
  form.append(
    h('div', { class: 'sheet__head' },
      h('h2', {}, title),
      subtitle ? h('p', { class: 'sheet__sub' }, subtitle) : null),
    body,
    h('div', { class: 'sheet__foot' },
      h('button', { class: 'btn', type: 'button', onclick: () => dialog.close('cancel') }, 'Cancel'),
      h('button', { class: 'btn btn--primary', type: 'submit' }, submitLabel)),
  );
  dialog.append(form);
  document.body.append(dialog);

  return new Promise((resolve) => {
    let done = false;
    dialog.addEventListener('close', () => {
      if (!done && dialog.returnValue !== 'cancel') {
        // A dialog dismissed with Escape counts as cancel.
        done = true;
        dialog.remove();
        resolve(false);
        return;
      }
      dialog.remove();
      resolve(dialog.returnValue === 'submit');
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const values = {};
      for (const field of fields) {
        const raw = data.get(field.name);
        values[field.name] = raw === null ? '' : String(raw);
      }
      const keepOpen = onSubmit(values, form) === false;
      if (keepOpen) return;
      done = true;
      dialog.close('submit');
    });
    dialog.showModal();
    const first = form.querySelector('input, select, textarea');
    if (first) first.focus();
  });
}

/** Yes/no dialog; resolves false when dismissed. */
export function confirmDialog({ title, body, confirmLabel = 'Delete', danger = false }) {
  const dialog = h('dialog', { class: 'sheet' });
  dialog.append(
    h('div', { class: 'sheet__head' }, h('h2', {}, title), h('p', { class: 'sheet__sub' }, body)),
    h('div', { class: 'sheet__foot' },
      h('button', { class: 'btn', type: 'button', onclick: () => dialog.close('cancel') }, 'Keep it'),
      h('button', {
        class: `btn ${danger ? 'btn--danger' : 'btn--primary'}`,
        type: 'button',
        onclick: () => dialog.close('yes'),
      }, confirmLabel)),
  );
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      const confirmed = dialog.returnValue === 'yes';
      dialog.remove();
      resolve(confirmed);
    });
    dialog.showModal();
  });
}

let toastTimer = null;

export function toast(message) {
  const existing = $('.toast');
  if (existing) existing.remove();
  const node = h('div', { class: 'toast', role: 'status' }, message);
  document.body.append(node);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.remove(), 2600);
}

/** Save a text file the browser builds itself; no request leaves the page. */
export function downloadText(filename, text, type = 'text/csv;charset=utf-8') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = h('a', { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** A signed money cell: expenses in ink, income in green. */
export function amountNode(cents, options = {}) {
  const showSign = options.showSign !== false;
  if (cents > 0) return h('span', { class: 'amount amount--in' }, showSign ? `+${money(cents)}` : money(cents));
  return h('span', { class: 'amount amount--out' }, money(cents));
}

export function chipFor(category) {
  return h('span', { class: 'chip' },
    h('span', { class: 'dot', style: `background:${category.color}` }),
    category.name);
}
