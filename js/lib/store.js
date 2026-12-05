import { cloudGet, cloudSet, firebaseConfigured, watchAuth } from './firebase.js';
import { TASKS, ACHIEVEMENTS } from './stats.js';
import { today, review } from './util.js';

const defaults = () => ({
  days: {}, vocab: {}, results: [], sessions: {}, notices: [], achievements: [], weeklyDone: {}, resources: {},
  settings: { studyTime: '19:00', reminders: true, push: false, theme: 'light', startDate: today(), weeklyReminder: true, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
});
const lsKey = (uid) => `en90:${uid || 'local'}`;
function load(uid) { try { const r = localStorage.getItem(lsKey(uid)); if (r) { const d = defaults(); const p = JSON.parse(r); return { ...d, ...p, settings: { ...d.settings, ...p.settings } }; } } catch (e) { /* ignore */ } return defaults(); }

export const app = { s: load(null), user: null, ready: false, mode: firebaseConfigured ? 'cloud' : 'local' };
const subs = new Set(); export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
const emit = () => subs.forEach((f) => f());
let loadedFor = firebaseConfigured ? 'none' : 'local'; let timer;

function persist() {
  const uid = app.user?.uid ?? null; if (!app.ready || loadedFor !== (uid ?? 'local')) return;
  localStorage.setItem(lsKey(uid), JSON.stringify(app.s));
  if (!firebaseConfigured || !uid) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    const s = app.s; const { settings, achievements, ...rest } = s;
    cloudSet('user_progress', uid, { uid, ...rest }).catch((e) => console.warn('sync progress', e));
    cloudSet('user_settings', uid, { uid, settings }).catch((e) => console.warn('sync settings', e));
    cloudSet('achievements', uid, { uid, ids: achievements }).catch(() => {});
    cloudSet('users', uid, { uid, email: app.user.email ?? null, name: app.user.displayName ?? null }).catch(() => {});
    s.results.slice(-5).forEach((r) => cloudSet('quiz_results', `${uid}_${r.id}`, { uid, ...r }).catch(() => {}));
    const dt = today(); cloudSet('study_sessions', `${uid}_${dt}`, { uid, date: dt, minutes: s.sessions[dt] ?? 0 }).catch(() => {});
    s.notices.slice(0, 5).forEach((n) => cloudSet('notifications', `${uid}_${n.id}`, { uid, ...n }).catch(() => {}));
  }, 1500);
}
function checkAchievements() {
  const newly = ACHIEVEMENTS.filter((a) => !app.s.achievements.includes(a.id) && a.check(app.s));
  if (newly.length) app.s = { ...app.s, achievements: [...app.s.achievements, ...newly.map((a) => a.id)], notices: [...newly.map((a) => ({ id: `ach-${a.id}`, text: `Achievement unlocked: ${a.title}`, at: new Date().toISOString(), read: false })), ...app.s.notices].slice(0, 100) };
}
function upd(fn) { app.s = fn(app.s); checkAchievements(); persist(); emit(); }
function withDay(p, day, fn) {
  const d = fn(p.days[day] ?? { tasks: {}, minutes: 0 }); const all = TASKS.every((t) => d.tasks[t.key]);
  return { ...p, days: { ...p.days, [day]: { ...d, lastAt: new Date().toISOString(), completedAt: all ? d.completedAt ?? new Date().toISOString() : undefined } } };
}

export const actions = {
  toggleTask: (day, k, v) => upd((p) => withDay(p, day, (d) => ({ ...d, tasks: { ...d.tasks, [k]: v ?? !d.tasks[k] } }))),
  addResult: (r, quizDay) => upd((p) => {
    let n = { ...p, results: [...(r.kind === 'quiz' ? p.results.filter((x) => !(x.kind === 'quiz' && x.ref === r.ref)) : p.results), r] };
    if (quizDay) n = withDay(n, quizDay, (d) => ({ ...d, tasks: { ...d.tasks, quiz: true }, quiz: { score: Math.round(r.percent), total: 100, at: r.at } }));
    return n;
  }),
  addMinutes: (day, min) => upd((p) => {
    const dt = today(); let n = { ...p, sessions: { ...p.sessions, [dt]: (p.sessions[dt] ?? 0) + min } };
    if (day) n = { ...n, days: { ...n.days, [day]: { ...(n.days[day] ?? { tasks: {}, minutes: 0 }), minutes: (n.days[day]?.minutes ?? 0) + min, lastAt: new Date().toISOString() } } };
    return n;
  }),
  vocabAct: (id, patch) => upd((p) => ({ ...p, vocab: { ...p.vocab, [id]: { ...(p.vocab[id] ?? { box: 0, due: today(), seen: 0 }), ...patch } } })),
  vocabReview: (id, correct) => upd((p) => { const cur = p.vocab[id] ?? { box: 0, due: today(), seen: 0 }; return { ...p, vocab: { ...p.vocab, [id]: { ...cur, saved: true, ...review(cur.box, correct), seen: cur.seen + 1 } } }; }),
  setSettings: (patch) => upd((p) => ({ ...p, settings: { ...p.settings, ...patch } })),
  setResource: (id, v) => upd((p) => ({ ...p, resources: { ...p.resources, [id]: v } })),
  notify: (text, id) => upd((p) => (p.notices.some((n) => id && n.id === id) ? p : { ...p, notices: [{ id: id ?? String(Date.now()), text, at: new Date().toISOString(), read: false }, ...p.notices].slice(0, 100) })),
  readAll: () => upd((p) => ({ ...p, notices: p.notices.map((n) => ({ ...n, read: true })) })),
  resetAll: () => { if (confirm('هتمسح كل التقدم من الجهاز ده (ومن السحابة بعد المزامنة القادمة). متأكد؟')) upd(() => defaults()); },
};

export async function initStore() {
  if (!firebaseConfigured) { app.s = load(null); app.ready = true; loadedFor = 'local'; checkAchievements(); emit(); return; }
  await new Promise((resolve) => {
    let first = true;
    watchAuth(async (u) => {
      app.user = u;
      if (u) {
        const local = load(u.uid); let merged = local;
        try {
          const [prog, set, ach] = await Promise.all([cloudGet('user_progress', u.uid), cloudGet('user_settings', u.uid), cloudGet('achievements', u.uid)]);
          if (prog) merged = { ...merged, days: prog.days ?? merged.days, vocab: prog.vocab ?? merged.vocab, results: prog.results ?? merged.results, sessions: prog.sessions ?? merged.sessions, notices: prog.notices ?? merged.notices, weeklyDone: prog.weeklyDone ?? merged.weeklyDone, resources: prog.resources ?? merged.resources };
          if (set?.settings) merged.settings = { ...merged.settings, ...set.settings };
          if (ach?.ids) merged.achievements = ach.ids;
        } catch (e) { console.warn('Cloud load failed, using local copy', e); }
        loadedFor = u.uid; app.s = merged; app.ready = true;
      } else { app.ready = true; }
      emit(); if (first) { first = false; resolve(); } else location.reload();
    });
  });
}

// study timer: adds 0.5 minute every 30 seconds while a study page (lesson/exam/practice) is open and visible
let timerOn = false, timerDay = null; export const setStudy = (on, day = null) => { timerOn = on; timerDay = day; };
setInterval(() => { if (timerOn && app.ready && document.visibilityState === 'visible' && (!firebaseConfigured || app.user)) actions.addMinutes(timerDay, 0.5); }, 30000);
