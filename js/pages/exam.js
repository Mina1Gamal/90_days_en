import { esc } from '../lib/util.js';
import { app, actions } from '../lib/store.js';
import { DAYS, LESSONS, questionPool } from '../data/index.js';
import { TASKS, WEIGHTS } from '../lib/stats.js';
import { card, empty, H, note, linkBtn, handlers } from '../ui/ui.js';
import { quizHtml } from '../ui/quiz.js';
import { recorderHtml } from '../ui/sections.js';

const FOCUS = { 26: ['grammar', 'vocabulary'], 27: ['listening'], 28: ['speaking'], 29: ['reading', 'writing'], 56: ['grammar', 'vocabulary'], 57: ['listening'], 58: ['speaking'], 59: ['writing'], 87: ['listening', 'reading'], 88: ['speaking'], 89: ['writing', 'speaking'] };
export function poolRange(day) {
  const m = DAYS[day - 1]; const inWeek = DAYS.filter((d) => d.week === m.week && d.kind === 'lesson').map((d) => d.day);
  if (m.kind === 'assessment' && [6, 12, 18].includes(day)) return inWeek;
  if (day <= 30) return DAYS.filter((d) => d.day <= 24 && d.kind === 'lesson').map((d) => d.day);
  if (day <= 60) return DAYS.filter((d) => d.day > 30 && d.day <= 54 && d.kind === 'lesson').map((d) => d.day);
  if (day === 90) return DAYS.filter((d) => d.kind === 'lesson').map((d) => d.day);
  return DAYS.filter((d) => d.day > 60 && d.day <= 84 && d.kind === 'lesson').map((d) => d.day);
}
const pick = (arr, n, seed) => { const a = [...arr]; let x = seed; const out = []; while (a.length && out.length < n) { x = (x * 9301 + 49297) % 233280; out.push(a.splice(x % a.length, 1)[0]); } return out; };
const RUBRIC = { writing: ['I answered the task completely', 'I used the grammar of the lesson', 'I checked spelling', 'I used lesson vocabulary', 'My text is clear and organized'], speaking: ['I understood the question', 'I answered in a full sentence', 'My pronunciation is close to the model', 'I did not stop for long pauses', 'I used lesson vocabulary'] };
const rub = (k) => `<div class="subbox mt"><div class="tiny">Self-check (each point = 20%)</div>${RUBRIC[k].map((t, i) => `<label class="row gap small"><input type="checkbox" class="rub-${k}" data-change="exrefresh">${t}</label>`).join('')}</div>`;

export function examPage(root, params) {
  const day = Number(params.day); const meta = DAYS[day - 1];
  if (!meta || meta.kind === 'lesson') { root.innerHTML = empty('Not an assessment day'); return; }
  const avail = poolRange(day).filter((d) => LESSONS[d]);
  if (avail.length < 3) { root.innerHTML = `<div class="stack">${H(`Day ${day}: ${esc(meta.titleEn)}`)}${empty('This assessment needs more lessons installed', 'الامتحان بيتبني من دروس الفترة دي، ولسه محتواها مش كامل في النسخة دي.')}</div>`; return; }
  const focus = FOCUS[day] ?? ['grammar', 'vocabulary', 'listening', 'reading', 'writing', 'speaking']; const full = focus.length > 3; const pool = questionPool(avail);
  const n = (k) => (full ? k : k * 2); const secs = [];
  ['grammar', 'vocabulary', 'listening', 'reading'].forEach((sk, i) => { if (focus.includes(sk)) secs.push({ skill: sk, qs: pick(pool[sk], n([10, 8, 6, 6][i]), day * 7 + i) }); });
  const wp = pick(avail.flatMap((d) => LESSONS[d].writing), 1, day)[0]; const sps = pick(avail.flatMap((d) => LESSONS[d].speaking.qa), 3, day + 3);
  const needW = focus.includes('writing'), needS = focus.includes('speaking');
  const res = {};
  const secHtml = secs.map((x) => `<div><h2 class="cap">${x.skill} <span class="small muted" style="font-weight:400">(${WEIGHTS[x.skill]}%)</span></h2>${!x.qs.length ? empty('No questions available yet') : (x.skill === 'listening' ? '<p class="small muted">اسمع النص من درس الاستماع المقابل لكل سؤال (Lesson → Listening) قبل ما تجاوب.</p>' : '') + quizHtml(x.qs, { allowRetry: false, finishLabel: `Submit ${x.skill}`, onFinish: (r) => { if (!res[x.skill]) { res[x.skill] = r; refresh(); } } })}</div>`).join('');
  root.innerHTML = `<div class="stack-l">${H(`Day ${day}: ${esc(meta.titleEn)}`, `${esc(meta.titleAr)} · أسئلة من ${avail.length} درس`)}
    ${note('الدرجة = Grammar 20% · Vocabulary 15% · Listening 15% · Reading 15% · Writing 15% · Speaking 20% (بتتحسب على الأقسام الموجودة في الاختبار ده). Grammar / Vocabulary / Listening / Reading بتتصحح تلقائيًا. Writing و Speaking بتقيّمهم بنفسك بمعيار من 5 نقاط، وده تقييم ذاتي مش تصحيح آلي.')}
    ${secHtml}
    ${needW && wp ? card(`<h2>Writing (${WEIGHTS.writing}%) <span class="small muted" style="font-weight:400">· self-assessed</span></h2><p class="b">${esc(wp.task)}</p><textarea class="txt mt" id="extxt" rows="5" placeholder="Write at least 10 words…" data-input="exrefresh"></textarea>${rub('writing')}<div class="mt">${note('Model: ' + esc(wp.model), 'green')}</div>`) : ''}
    ${needS ? card(`<h2>Speaking (${WEIGHTS.speaking}%) <span class="small muted" style="font-weight:400">· self-assessed</span></h2>${sps.map((q) => `<div class="mb"><p class="b">${esc(q.q)}</p>${recorderHtml(q.model)}</div>`).join('')}${rub('speaking')}`) : ''}
    <div id="exfin"><button class="btn btn-gold" id="exbtn" disabled>Finish assessment &amp; save result</button><span class="small muted" id="exhint" style="margin-inline-start:.75rem">سلّم كل الأقسام الأول (واكتب وقيّم لو فيه Writing / Speaking).</span></div></div>`;
  const cnt = (k) => root.querySelectorAll(`.rub-${k}:checked`).length;
  function can() {
    const auto = secs.every((x) => res[x.skill]);
    const w = !needW || ((root.querySelector('#extxt')?.value.trim().split(/\s+/).filter(Boolean).length || 0) >= 10 && cnt('writing') > 0);
    const s = !needS || cnt('speaking') > 0; return auto && w && s;
  }
  function refresh() { const b = root.querySelector('#exbtn'); if (b) { b.disabled = !can(); root.querySelector('#exhint').hidden = !b.disabled; } }
  handlers.exrefresh = refresh;
  root.querySelector('#exbtn').onclick = () => {
    const bySkill = {}; const per = {}; let wsum = 0, wtot = 0;
    secs.forEach((x) => { const r = res[x.skill]; bySkill[x.skill] = { c: r.correct, t: r.total }; per[x.skill] = r.percent; });
    if (needW) { bySkill.writing = { c: cnt('writing'), t: 5 }; per.writing = cnt('writing') * 20; }
    if (needS) { bySkill.speaking = { c: cnt('speaking'), t: 5 }; per.speaking = cnt('speaking') * 20; }
    Object.entries(per).forEach(([k, p]) => { wsum += WEIGHTS[k] * p; wtot += WEIGHTS[k]; });
    const percent = Math.round(wsum / wtot);
    actions.addResult({ id: `e${day}-${Date.now()}`, kind: 'exam', ref: `day-${day}`, day, at: new Date().toISOString(), percent, bySkill, weighted: percent, selfRated: { ...(needW ? { writing: per.writing } : {}), ...(needS ? { speaking: per.speaking } : {}) } });
    TASKS.forEach((t) => actions.toggleTask(day, t.key, true)); actions.notify(`Day ${day} assessment finished: ${percent}%`);
    root.querySelector('#exfin').innerHTML = card(`<div class="stat-v huge-n">${percent}%</div><div class="small muted">${Object.entries(per).map(([k, v]) => `${k}: ${v}%`).join(' · ')}</div><p dir="rtl" class="ar mt">${percent >= 85 ? 'ممتاز. مستواك ثابت.' : percent >= 70 ? 'كويس. راجع الأخطاء وكمّل.' : 'محتاج مراجعة قبل ما تكمل. ارجع للدروس بتاعت الأقسام الضعيفة.'}</p><div class="row gap mt">${linkBtn('#/progress', 'My Progress')}${linkBtn('#/tests', 'Tests', 'ghost')}</div>`, 'gold-b');
  };
}
