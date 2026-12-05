export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const addDays = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
// Leitner spaced repetition: boxes 0..5, intervals in days
export const INTERVALS = [0, 1, 2, 4, 8, 16];
export function review(box, correct) { const nb = correct ? Math.min(5, box + 1) : 0; return { box: nb, due: addDays(today(), INTERVALS[nb] || 1) }; }
export const stripAlt = (en) => en.replace(/ \/ .*$/, '');
