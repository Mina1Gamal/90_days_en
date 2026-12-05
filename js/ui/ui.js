import { esc } from '../lib/util.js';
import { speak, ttsSupported } from '../lib/speech.js';

export const handlers = {};
export const registry = new Map(); let rid = 0;
export const reg = (obj) => { const id = 'r' + ++rid; registry.set(id, obj); return id; };

export const card = (inner, cls = '') => `<div class="card ${cls}">${inner}</div>`;
export const H = (title, sub) => `<div class="page-head"><h1>${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div>`;
export const btn = (label, { act = '', variant = 'primary', attrs = '', cls = '' } = {}) => `<button type="button" class="btn btn-${variant} ${cls}" ${act ? `data-act="${act}"` : ''} ${attrs}>${label}</button>`;
export const linkBtn = (href, label, variant = 'primary', cls = '') => `<a class="btn btn-${variant} ${cls}" href="${href}">${label}</a>`;
export const badge = (label, tone = 'navy') => `<span class="badge badge-${tone}">${label}</span>`;
export const ar = (inner, cls = '') => `<div dir="rtl" lang="ar" class="ar ${cls}">${inner}</div>`;
export const note = (inner, tone = 'gold') => `<div dir="auto" class="note note-${tone}">${inner}</div>`;
export const empty = (title, hint = '') => `<div class="empty"><div class="b">${title}</div>${hint ? `<div dir="auto" class="mt">${hint}</div>` : ''}</div>`;
export const progress = (v, color = '') => `<div class="bar"><div class="bar-fill ${color}" style="width:${Math.max(0, Math.min(100, v))}%"></div></div>`;
export const say = (text, label = '') => `<button type="button" class="say" title="Listen" aria-label="Listen" data-act="say" data-text="${esc(text)}" ${ttsSupported ? '' : 'disabled'}>🔊${label ? `<span>${label}</span>` : ''}</button>`;
export const stat = (label, value) => `<div class="card stat"><div class="stat-l">${label}</div><div class="stat-v">${value}</div></div>`;
export const select = (id, opts, val, attrs = '') => `<select id="${id}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

/** Horizontal/vertical bar chart in plain HTML/CSS. data: [{label, value}] */
export function barChart(data, { max = 0, unit = '' } = {}) {
  const m = max || Math.max(1, ...data.map((d) => d.value || 0));
  return `<div class="chart">${data.map((d) => `<div class="chart-col"><div class="chart-val">${d.value === null || d.value === undefined ? '—' : d.value + unit}</div><div class="chart-bar-wrap"><div class="chart-bar" style="height:${d.value ? Math.max(3, (d.value / m) * 100) : 0}%"></div></div><div class="chart-lbl">${esc(d.label)}</div></div>`).join('')}</div>`;
}

// ---- global event delegation ----
document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const h = handlers[el.dataset.act]; if (h) h(el, e); });
document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (!el) return; const h = handlers[el.dataset.change]; if (h) h(el, e); });
document.addEventListener('input', (e) => { const el = e.target.closest('[data-input]'); if (!el) return; const h = handlers[el.dataset.input]; if (h) h(el, e); });

handlers.say = (el) => speak(el.dataset.text);
handlers.toggle = (el) => { const t = document.querySelector(el.dataset.target); if (!t) return; t.hidden = !t.hidden; if (el.dataset.on) el.textContent = t.hidden ? el.dataset.off : el.dataset.on; };

// ---- components that need their own state are mounted after render ----
const mounters = {};
export const onHydrate = (name, fn) => { mounters[name] = fn; };
export function hydrate(root) {
  root.querySelectorAll('[data-mount]').forEach((el) => { if (el.dataset.mounted) return; el.dataset.mounted = '1'; const f = mounters[el.dataset.mount]; if (f) f(el); });
}
export const mountPoint = (name, obj, cls = '') => `<div class="${cls}" data-mount="${name}" data-key="${reg(obj)}"></div>`;
