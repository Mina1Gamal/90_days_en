import { DAYS, LESSONS } from '../data/index.js';
import { today, addDays } from './util.js';
export const TASKS = [
  { key: 'grammar', label: 'Grammar', ar: 'القاعدة', minutes: 10 },
  { key: 'vocab', label: 'Vocabulary', ar: 'المفردات', minutes: 10 },
  { key: 'listening', label: 'Listening', ar: 'الاستماع', minutes: 8 },
  { key: 'speaking', label: 'Speaking', ar: 'المحادثة', minutes: 10 },
  { key: 'reading', label: 'Reading', ar: 'القراءة', minutes: 8 },
  { key: 'writing', label: 'Writing', ar: 'الكتابة', minutes: 8 },
  { key: 'quiz', label: 'Daily Quiz', ar: 'اختبار اليوم', minutes: 6 },
];
export const SKILLS = ['grammar', 'vocabulary', 'listening', 'reading', 'writing', 'speaking'];
export const WEIGHTS = { grammar: 20, vocabulary: 15, listening: 15, reading: 15, writing: 15, speaking: 20 };
export const isDone = (s, d) => Boolean(s.days[d]?.completedAt);
export const completedCount = (s) => DAYS.filter((d) => isDone(s, d.day)).length;
export const currentDay = (s) => (DAYS.find((d) => !isDone(s, d.day)) || DAYS[89]).day;
export const lastStudied = (s) => { const a = Object.entries(s.days).filter(([, v]) => v.lastAt).sort((x, y) => (y[1].lastAt > x[1].lastAt ? 1 : -1)); return a.length ? Number(a[0][0]) : null; };
export const totalHours = (s) => Object.values(s.sessions).reduce((a, b) => a + b, 0) / 60;
export const vocabMastered = (s) => Object.values(s.vocab).filter((v) => v.box >= 3).length;
export const vocabSaved = (s) => Object.values(s.vocab).filter((v) => v.saved).length;
export const avgQuiz = (s) => { const q = s.results.filter((r) => r.kind === 'quiz'); return q.length ? Math.round(q.reduce((a, r) => a + r.percent, 0) / q.length) : null; };
export function skillScores(s) {
  const acc = {};
  for (const r of s.results) for (const [k, v] of Object.entries(r.bySkill || {})) { if (!v) continue; acc[k] ??= { c: 0, t: 0 }; acc[k].c += v.c; acc[k].t += v.t; }
  const out = {}; for (const k of SKILLS) out[k] = acc[k] && acc[k].t ? Math.round((acc[k].c / acc[k].t) * 100) : null; return out;
}
export function taskProgress(s, key) {
  const total = Object.keys(LESSONS).length || 1;
  return Math.round((Object.values(s.days).filter((d) => d.tasks && d.tasks[key]).length / total) * 100);
}
export const studyDates = (s) => Object.entries(s.sessions).filter(([, m]) => m > 0).map(([d]) => d).sort();
export function streak(s) { const set = new Set(studyDates(s)); let d = today(); if (!set.has(d)) d = addDays(d, -1); let n = 0; while (set.has(d)) { n++; d = addDays(d, -1); } return n; }
export function bestStreak(s) { let best = 0, cur = 0, prev = ''; for (const d of studyDates(s)) { cur = prev && addDays(prev, 1) === d ? cur + 1 : 1; best = Math.max(best, cur); prev = d; } return best; }
export function expectedDay(s) { const diff = Math.floor((Date.now() - new Date(s.settings.startDate + 'T00:00:00').getTime()) / 86400000); return Math.max(1, Math.min(90, Math.floor(diff * 6 / 7) + 1)); }
export const behindBy = (s) => Math.max(0, expectedDay(s) - 1 - completedCount(s));
export const dayTasksDone = (s, d) => TASKS.filter((t) => s.days[d]?.tasks?.[t.key]).length;
export function weekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())); const dn = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - dn);
  const y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); return `${d.getUTCFullYear()}-W${String(Math.ceil(((+d - +y0) / 86400000 + 1) / 7)).padStart(2, '0')}`;
}
export function curriculumWeekStats(s, week) {
  const days = DAYS.filter((d) => d.week === week).map((d) => d.day); const completed = days.filter((d) => isDone(s, d));
  const rs = s.results.filter((r) => r.day && days.includes(r.day)); const sk = {};
  rs.forEach((r) => Object.entries(r.bySkill || {}).forEach(([k, v]) => { if (!v) return; sk[k] ??= { c: 0, t: 0 }; sk[k].c += v.c; sk[k].t += v.t; }));
  const pc = Object.entries(sk).map(([k, v]) => ({ k, p: Math.round((v.c / v.t) * 100) }));
  return { days, completed, results: rs, weak: pc.filter((x) => x.p < 70).map((x) => x.k), strong: pc.filter((x) => x.p >= 85).map((x) => x.k), newWords: days.flatMap((d) => LESSONS[d]?.vocab.map((v) => v.en) ?? []) };
}
export const ACHIEVEMENTS = [
  { id: 'first-lesson', title: 'First Lesson', ar: 'أول درس مكتمل', check: (s) => completedCount(s) >= 1 },
  { id: 'week-1', title: 'Week 1 Complete', ar: 'خلّصت الأسبوع الأول', check: (s) => DAYS.filter((d) => d.week === 1).every((d) => isDone(s, d.day)) },
  { id: 'streak-3', title: '3-Day Streak', ar: 'مذاكرة 3 أيام ورا بعض', check: (s) => bestStreak(s) >= 3 },
  { id: 'streak-7', title: '7-Day Streak', ar: 'مذاكرة 7 أيام ورا بعض', check: (s) => bestStreak(s) >= 7 },
  { id: 'streak-30', title: '30-Day Streak', ar: 'مذاكرة 30 يوم ورا بعض', check: (s) => bestStreak(s) >= 30 },
  { id: 'words-50', title: '50 Words Mastered', ar: '50 كلمة متقنة', check: (s) => vocabMastered(s) >= 50 },
  { id: 'words-200', title: '200 Words Mastered', ar: '200 كلمة متقنة', check: (s) => vocabMastered(s) >= 200 },
  { id: 'perfect-quiz', title: 'Perfect Quiz', ar: 'اختبار يومي 100%', check: (s) => s.results.some((r) => r.kind === 'quiz' && r.percent === 100) },
  { id: 'lessons-10', title: '10 Lessons', ar: '10 دروس', check: (s) => completedCount(s) >= 10 },
  { id: 'lessons-30', title: 'Phase 1 Done', ar: 'خلّصت المرحلة الأولى', check: (s) => DAYS.filter((d) => d.day <= 30).every((d) => isDone(s, d.day)) },
  { id: 'lessons-60', title: 'Phase 2 Done', ar: 'خلّصت المرحلة التانية', check: (s) => DAYS.filter((d) => d.day <= 60).every((d) => isDone(s, d.day)) },
  { id: 'lessons-90', title: '90 Days Done', ar: 'خلّصت الـ 90 يوم', check: (s) => completedCount(s) >= 90 },
  { id: 'exam-pass', title: 'First Exam Passed (70%+)', ar: 'نجحت في أول امتحان', check: (s) => s.results.some((r) => r.kind === 'exam' && r.percent >= 70) },
];
