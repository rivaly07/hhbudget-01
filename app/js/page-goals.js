// Goals: the four savings targets with a ring each, a contribute/withdraw dialog that writes to the
// ledger, and a monthly amount the household can move without leaving the page.

import {
  contributeToGoal,
  getDatabase,
  goalProgress,
  monthTotals,
  setGoalMonthly,
} from './store.js';
import { money, monthName, percent } from './format.js';
import { $, filled, formDialog, h, initShell, mountMonthBar, toast } from './ui.js';
import { progressRing } from './charts.js';

let month = initShell('goals');

function renderKpis() {
  const db = getDatabase();
  const saved = db.goals.reduce((sum, goal) => sum + goal.saved, 0);
  const target = db.goals.reduce((sum, goal) => sum + goal.target, 0);
  const monthly = db.goals.reduce((sum, goal) => sum + goal.monthly, 0);
  const finished = db.goals
    .map((goal) => ({ goal, progress: goalProgress(goal) }))
    .filter((row) => row.progress.finish)
    .sort((a, b) => (a.progress.finish < b.progress.finish ? -1 : 1))[0];

  const tile = (label, value, meta, tone) => h('div', { class: `kpi ${tone || ''}`.trim() },
    h('span', { class: 'kpi__label' }, label),
    h('span', { class: 'kpi__value' }, value),
    h('span', { class: 'kpi__meta' }, meta));

  filled($('#goal-kpis'),
    tile('Set aside', money(saved), `${db.goals.length} goals · ${percent(target ? saved / target : 0)} of the way`, 'kpi--green'),
    tile('Total targets', money(target), `${money(Math.max(0, target - saved))} still to find`),
    tile('Monthly commitment', money(monthly), `${percent(monthly / Math.max(1, monthTotals(db, month).income))} of ${monthName(month)} income`),
    tile('First to finish', finished ? monthName(finished.progress.finish) : '—', finished ? finished.goal.name : 'nothing running', 'kpi--clay'));
}

async function openContribution(goal, direction, key) {
  const verb = direction > 0 ? 'Contribute to' : 'Withdraw from';
  const ok = await formDialog({
    title: `${verb} ${goal.name}`,
    subtitle: direction > 0
      ? `${money(goal.saved)} saved of ${money(goal.target)}. The amount is written to the ${monthName(key)} ledger.`
      : `${money(goal.saved)} is saved. A withdrawal does not touch the ledger — it only moves this goal back.`,
    fields: [
      { name: 'amount', label: 'Amount in dollars', type: 'number', step: '0.01', min: '0.01', placeholder: '50.00', required: true },
    ],
    submitLabel: direction > 0 ? 'Add to goal' : 'Withdraw',
    onSubmit: (values) => {
      const dollars = Number(values.amount);
      if (!Number.isFinite(dollars) || dollars <= 0) return false;
      const cents = Math.round(dollars * 100) * direction;
      if (direction < 0 && -cents > goal.saved) return false;
      contributeToGoal(goal.id, cents, key);
      toast(direction > 0 ? `${money(Math.round(dollars * 100))} added to ${goal.name}` : `${money(Math.round(dollars * 100))} taken out of ${goal.name}`);
      render(key);
      return true;
    },
  });
  return ok;
}

async function openMonthly(goal) {
  const ok = await formDialog({
    title: `Monthly amount for ${goal.name}`,
    subtitle: 'This is what the household sets aside each month at the current pace.',
    fields: [
      { name: 'amount', label: 'Monthly in dollars', type: 'number', step: '1', min: '0', value: (goal.monthly / 100).toFixed(0), required: true },
    ],
    submitLabel: 'Set amount',
    onSubmit: (values) => {
      const dollars = Number(values.amount);
      if (!Number.isFinite(dollars) || dollars < 0) return false;
      setGoalMonthly(goal.id, Math.round(dollars * 100));
      toast(`${goal.name} now saves ${money(Math.round(dollars * 100))} a month`);
      render(month);
      return true;
    },
  });
  return ok;
}

function goalCard(goal, key) {
  const progress = goalProgress(goal);
  const finish = progress.finish ? monthName(progress.finish) : 'no date yet';

  return h('article', { class: 'card goalcard' },
    h('div', { class: 'goalcard__head' },
      h('div', {},
        h('h2', { class: 'goalcard__name' }, goal.name),
        h('p', { class: 'goalcard__note' }, goal.note)),
      progressRing(progress.fraction, {
        size: 74,
        thickness: 7,
        color: goal.color,
        label: `${goal.name}: ${percent(progress.fraction)} of ${money(goal.target)}`,
      })),
    h('div', { class: 'goalcard__amounts' },
      h('span', { class: 'goalcard__saved' }, money(goal.saved)),
      h('span', { class: 'goalcard__target' }, `of ${money(goal.target)}`)),
    h('div', { class: 'bar' }, h('div', { class: 'bar__fill', style: `width:${Math.round(progress.fraction * 100)}%;background:${goal.color}` })),
    h('div', { class: 'goalcard__meta' },
      h('span', {}, progress.done ? 'Fully funded' : `${money(progress.remaining)} to go`),
      h('span', {}, progress.done ? 'ready to spend' : `at ${money(goal.monthly)}/mo`)),
    h('div', { class: 'goalcard__meta' },
      h('span', {}, progress.done ? 'Goal met' : `likely ${finish}`),
      h('button', {
        class: 'btn btn--sm btn--ghost',
        type: 'button',
        onclick: () => openMonthly(goal),
      }, 'Change monthly')),
    h('div', { class: 'goalcard__actions' },
      h('button', { class: 'btn btn--sm btn--primary', type: 'button', onclick: () => openContribution(goal, 1, key) }, '+ Contribute'),
      h('button', { class: 'btn btn--sm', type: 'button', onclick: () => openContribution(goal, -1, key) }, 'Withdraw')));
}

export function render(key) {
  month = key;
  mountMonthBar(key, render);
  renderKpis();
  const db = getDatabase();
  filled($('#goals'), ...db.goals.map((goal) => goalCard(goal, key)));
}

render(month);
