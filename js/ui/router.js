import { hydrate } from './ui.js';
const routes = []; let notFound = null;
export const route = (pattern, fn) => routes.push({ re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });
export const setNotFound = (fn) => { notFound = fn; };
export function parse() {
  const h = location.hash.replace(/^#/, '') || '/'; const [path, qs] = h.split('?'); return { path: path.replace(/\/+$/, '') || '/', q: Object.fromEntries(new URLSearchParams(qs || '')) };
}
let before = () => true, after = () => {};
export const onRoute = (b, a) => { before = b; after = a; };
export function rerender() { render(true); }
let lastPath = '';
function render(keepScroll) {
  const { path, q } = parse();
  const gate = before(path); if (gate !== true) { return; }
  const root = document.getElementById('view');
  for (const r of routes) { const m = r.re.exec(path); if (m) { root.innerHTML = ''; r.fn(root, { ...(m.groups || {}) }, q); hydrate(root); after(path); if (!keepScroll || path !== lastPath) window.scrollTo(0, 0); lastPath = path; return; } }
  root.innerHTML = '<div class="empty">Page not found</div>'; after(path);
}
window.addEventListener('hashchange', () => render(false));
export const start = () => render(false);
export const go = (hash) => { location.hash = hash; };
