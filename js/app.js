import { esc } from './lib/util.js';
import { app, actions, initStore, subscribe, setStudy } from './lib/store.js';
import { firebaseConfigured, logout } from './lib/firebase.js';
import { behindBy, currentDay, streak, weekKey } from './lib/stats.js';
import { today } from './lib/util.js';
import { route, start, onRoute, parse, go } from './ui/router.js';
import { handlers } from './ui/ui.js';
import './ui/quiz.js'; import './ui/sections.js';
import dashboard from './pages/dashboard.js';
import * as lessons from './pages/lessons.js';
import * as library from './pages/library.js';
import * as centers from './pages/centers.js';
import * as misc from './pages/misc.js';
import * as exam from './pages/exam.js';
import login from './pages/login.js';

export const NAV = [
  ['/', 'Home Dashboard', '🏠'], ['/roadmap', '90-Day Roadmap', '🗺️'], ['/today', "Today's Lesson", '📖'], ['/lessons', 'All Lessons', '📚'],
  ['/grammar', 'Grammar Academy', '🎓'], ['/vocabulary', 'Vocabulary Library', '🔤'], ['/phrasebook', 'Business Phrasebook', '💬'],
  ['/hospitality', 'Hospitality English', '🏨'], ['/learning-development', 'Learning & Development', '💼'],
  ['/listening', 'Listening Center', '🎧'], ['/speaking', 'Speaking Center', '🎤'], ['/reading', 'Reading Center', '📰'], ['/writing', 'Writing Center', '✍️'],
  ['/practice', 'Practice Center', '🏋️'], ['/tutor', 'AI English Tutor', '🤖'], ['/resources', 'Video & Resources', '🎬'], ['/tests', 'Tests & Assessments', '📝'],
  ['/progress', 'My Progress', '📈'], ['/reports', 'Weekly Reports', '📊'], ['/achievements', 'Achievements & Streak', '🏆'], ['/settings', 'Settings & Notifications', '⚙️'],
];

route('/', dashboard); route('/roadmap', lessons.roadmap); route('/today', (r) => go('#/lesson/' + currentDay(app.s))); route('/lessons', lessons.allLessons);
route('/lesson/:day', lessons.lessonPage); route('/exam/:day', exam.examPage);
route('/grammar', library.grammarAcademy); route('/vocabulary', library.vocabulary); route('/phrasebook', library.phrasebook);
route('/hospitality', library.hospitality); route('/learning-development', library.learningDev);
route('/listening', (r) => centers.skillCenter(r, 'listening')); route('/speaking', (r) => centers.skillCenter(r, 'speaking'));
route('/reading', (r) => centers.skillCenter(r, 'reading')); route('/writing', (r) => centers.skillCenter(r, 'writing'));
route('/practice', centers.practice); route('/tutor', misc.tutor); route('/resources', misc.resources); route('/tests', misc.tests);
route('/progress', misc.progress); route('/reports', misc.reports); route('/achievements', misc.achievements); route('/settings', misc.settings);

function chrome() {
  document.getElementById('app').innerHTML = `
  <header class="top"><div class="row gap"><button class="icon-btn menu-btn" aria-label="Menu" data-act="menu">☰</button><div class="brand"><span class="gold">EN90</span> Academy</div></div>
    <div class="row gap"><span class="pill" id="streak-pill"></span><button class="icon-btn" aria-label="Toggle dark mode" data-act="theme" id="theme-btn"></button>
    <div class="rel"><button class="icon-btn" aria-label="Notifications" data-act="bell">🔔<span class="dot" id="bell-n" hidden></span></button><div class="pop" id="bell-pop" hidden></div></div>
    <button class="icon-btn" aria-label="Log out" data-act="logout" id="logout-btn" hidden>⎋</button></div></header>
  <div class="shell"><aside class="side" id="side"><nav>${NAV.map(([to, l, i]) => `<a href="#${to}" data-nav="${to}"><span>${i}</span>${l}${to === '/today' ? '<span class="today-badge" id="today-badge"></span>' : ''}</a>`).join('')}</nav>
    <div class="note note-orange small" id="local-note" hidden>Local mode: التقدم محفوظ على الجهاز ده فقط. فعّل Firebase علشان يتزامن بين الأجهزة (شوف README).</div></aside>
  <main id="view" class="main"></main></div>`;
  document.getElementById('local-note').hidden = firebaseConfigured;
}
function refreshChrome() {
  const s = app.s; document.documentElement.classList.toggle('dark', s.settings.theme === 'dark');
  const q = (id) => document.getElementById(id); if (!q('streak-pill')) return;
  q('streak-pill').textContent = `🔥 ${streak(s)} day streak`; q('theme-btn').textContent = s.settings.theme === 'dark' ? '☀️' : '🌙';
  const unread = s.notices.filter((n) => !n.read).length; q('bell-n').hidden = !unread; q('bell-n').textContent = unread;
  q('today-badge').textContent = 'D' + currentDay(s); q('logout-btn').hidden = !(firebaseConfigured && app.user);
  const pop = q('bell-pop'); if (!pop.hidden) pop.innerHTML = s.notices.length ? s.notices.slice(0, 15).map((n) => `<div class="npop">${esc(n.text)}<div class="tiny">${new Date(n.at).toLocaleString()}</div></div>`).join('') : '<div class="muted small">No notifications yet.</div>';
}
handlers.menu = () => document.getElementById('side').classList.toggle('open');
handlers.theme = () => actions.setSettings({ theme: app.s.settings.theme === 'dark' ? 'light' : 'dark' });
handlers.bell = () => { const p = document.getElementById('bell-pop'); p.hidden = !p.hidden; if (!p.hidden) { actions.readAll(); refreshChrome(); } };
handlers.logout = async () => { await logout(); location.hash = '#/login'; location.reload(); };

function reminders() {
  const s = app.s; if (!s.settings.reminders) return;
  const has = (k) => s.notices.some((n) => n.id === k); const now = new Date(); const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`; const d = currentDay(s);
  if (hhmm >= s.settings.studyTime && !s.days[d]?.completedAt && !has(`due-${today()}`)) actions.notify(`Time to learn English! Your Day ${d} lesson is waiting for you.`, `due-${today()}`);
  if (behindBy(s) > 0 && !has(`late-${today()}`)) actions.notify(`You are ${behindBy(s)} lesson(s) behind your plan. Catch up today.`, `late-${today()}`);
  if (s.settings.weeklyReminder && now.getDay() === 5 && !has(`wk-${weekKey()}`)) actions.notify('Weekly review: open Weekly Reports and revise this week.', `wk-${weekKey()}`);
}

onRoute((path) => {
  if (firebaseConfigured && !app.user && path !== '/login') { location.hash = '#/login'; return false; }
  if (path === '/login') { if (!firebaseConfigured || app.user) { location.hash = '#/'; return false; } document.getElementById('app').innerHTML = '<main id="view"></main>'; return true; }
  if (!document.querySelector('.shell')) { chrome(); refreshChrome(); }
  return true;
}, (path) => {
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === path || (a.dataset.nav !== '/' && path.startsWith(a.dataset.nav + '/'))));
  document.getElementById('side')?.classList.remove('open');
  setStudy(/^\/(lesson|exam)\//.test(path) || path === '/practice', Number((/^\/(lesson|exam)\/(\d+)/.exec(path) || [])[2]) || null);
});
route('/login', login);

(async function main() {
  await initStore();
  subscribe(refreshChrome);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
  start(); reminders(); setInterval(reminders, 60000);
})();
