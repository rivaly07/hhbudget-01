// Charts drawn by hand as inline SVG: the category donut, the six-month income/spending bars, the goal rings.
// No library, no canvas, no images, no external namespace call — every mark is a shape built from a string
// and handed to the page as a real element.

import { moneyWhole, monthShort, percent } from './format.js';

const escape = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function attrs(map) {
  return Object.entries(map)
    .filter(([, value]) => value !== null && value !== undefined)
    .map(([key, value]) => ` ${key}="${escape(value)}"`)
    .join('');
}

/** Turn a markup string into the single element it describes. */
function node(markup) {
  const host = document.createElement('div');
  host.innerHTML = markup;
  return host.firstElementChild;
}

const text = (x, y, size, fill, content, extra = {}) => `<text${attrs({
  x,
  y,
  'text-anchor': 'middle',
  'font-size': size,
  fill,
  ...extra,
})}>${escape(content)}</text>`;

/**
 * Spending donut. segments: [{ name, value, color }] in cents.
 * Returns an <svg> whose middle holds the total.
 */
export function donutChart(segments, options = {}) {
  const { size = 160, thickness = 21, title = 'Spent' } = options;
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const center = size / 2;
  const radius = center - thickness / 2 - 2;
  const circumference = 2 * Math.PI * radius;
  const label = `${title}: ${segments.map((s) => `${s.name} ${percent(total ? s.value / total : 0)}`).join(', ')}`;
  const parts = [`<svg${attrs({
    class: 'donut',
    viewBox: `0 0 ${size} ${size}`,
    role: 'img',
    'aria-label': label,
  })}>`];

  parts.push(`<circle${attrs({
    cx: center,
    cy: center,
    r: radius,
    fill: 'none',
    stroke: '#eee6d6',
    'stroke-width': thickness,
  })}/>`);

  let offset = 0;
  for (const segment of segments) {
    if (segment.value <= 0) continue;
    const share = total ? segment.value / total : 0;
    const length = Math.max(0, share * circumference - 1.4);
    parts.push(`<circle${attrs({
      cx: center,
      cy: center,
      r: radius,
      fill: 'none',
      stroke: segment.color,
      'stroke-width': thickness,
      'stroke-dasharray': `${length} ${circumference - length}`,
      'stroke-dashoffset': -offset,
      transform: `rotate(-90 ${center} ${center})`,
    })}/>`);
    offset += share * circumference;
  }

  parts.push(text(center, center + 1, 17, '#1b2a22', moneyWhole(total), { 'font-weight': 600 }));
  parts.push(text(center, center + 17, 9, '#74786b', title.toUpperCase(), { 'letter-spacing': 1.1 }));
  parts.push('</svg>');
  return node(parts.join(''));
}

/**
 * Grouped columns: income beside spending for each month.
 * series: [{ key, income, spent }]
 */
export function barChart(series, options = {}) {
  const { width = 560, height = 196, highlight = null } = options;
  const pad = { top: 12, right: 6, bottom: 22, left: 38 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const peak = Math.max(1, ...series.flatMap((entry) => [entry.income, entry.spent]));
  const step = Math.pow(10, Math.floor(Math.log10(peak)) - 1);
  const max = Math.ceil((peak * 1.08) / step) * step;
  const slot = innerW / series.length;
  const barW = Math.min(19, slot * 0.28);
  const scaleY = (value) => pad.top + innerH - (value / max) * innerH;
  const parts = [`<svg${attrs({ viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': 'Income and spending by month' })}>`];

  for (let line = 0; line <= 2; line += 1) {
    const value = (max / 2) * line;
    const y = scaleY(value);
    parts.push(`<line${attrs({
      x1: pad.left,
      x2: width - pad.right,
      y1: y,
      y2: y,
      stroke: line === 0 ? '#d9cfb9' : '#ece3d1',
      'stroke-width': 1,
    })}/>`);
    parts.push(`<text${attrs({
      x: pad.left - 7,
      y: y + 3,
      'text-anchor': 'end',
      'font-size': 9,
      fill: '#8b8e80',
    })}>${escape(moneyWhole(value))}</text>`);
  }

  series.forEach((entry, index) => {
    const centerX = pad.left + slot * index + slot / 2;
    const isCurrent = entry.key === highlight;
    for (const [value, color, shift] of [
      [entry.income, '#2f6350', -barW - 2],
      [entry.spent, '#b0512c', 2],
    ]) {
      const y = scaleY(value);
      parts.push(`<rect${attrs({
        x: centerX + shift,
        y,
        width: barW,
        height: Math.max(1, pad.top + innerH - y),
        rx: 2.5,
        fill: color,
        opacity: isCurrent || !highlight ? 1 : 0.55,
      })}/>`);
    }
    parts.push(`<text${attrs({
      x: centerX,
      y: height - 6,
      'text-anchor': 'middle',
      'font-size': 10,
      fill: isCurrent ? '#1b2a22' : '#8b8e80',
      'font-weight': isCurrent ? 700 : 400,
    })}>${escape(monthShort(entry.key))}</text>`);
  });

  parts.push('</svg>');
  return node(parts.join(''));
}

/** A partial ring for one savings goal. */
export function progressRing(fraction, options = {}) {
  const { size = 82, thickness = 8, color = '#2f6350', label = '' } = options;
  const center = size / 2;
  const radius = center - thickness / 2 - 1;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, fraction));
  const parts = [`<svg${attrs({
    class: 'ring',
    viewBox: `0 0 ${size} ${size}`,
    width: size,
    height: size,
    role: 'img',
    'aria-label': label || `${percent(clamped)} saved`,
  })}>`];
  parts.push(`<circle${attrs({
    cx: center,
    cy: center,
    r: radius,
    fill: 'none',
    stroke: '#eee6d6',
    'stroke-width': thickness,
  })}/>`);
  if (clamped > 0) {
    parts.push(`<circle${attrs({
      cx: center,
      cy: center,
      r: radius,
      fill: 'none',
      stroke: color,
      'stroke-width': thickness,
      'stroke-linecap': 'round',
      'stroke-dasharray': `${clamped * circumference} ${circumference}`,
      transform: `rotate(-90 ${center} ${center})`,
    })}/>`);
  }
  parts.push(text(center, center + 4, 15, '#1b2a22', percent(clamped), { 'font-weight': 650 }));
  parts.push('</svg>');
  return node(parts.join(''));
}
