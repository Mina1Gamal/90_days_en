import { esc } from '../lib/util.js';
import { app, actions } from '../lib/store.js';
import { DAYS, LESSONS, PHASES, RESOURCES, WEEKS, hasContent, weekDays } from '../data/index.js';
import { TASKS, currentDay, dayTasksDone, isDone } from '../lib/stats.js';
import { card, ar, badge, btn, linkBtn, note, empty, progress, H, handlers, select } from '../ui/ui.js';
import { quizHtml } from '../ui/quiz.js';
import { grammarBlock, vocabBlock, listeningBlock, speakingBlock, readingBlock, writingBlock } from '../ui/sections.js';
import { rerender } from '../ui/router.js';

export function roadmap(root) {
  const s = app.s; const cd = currentDay(s);
  root.innerHTML = `<div class="stack-l">${H('90-Day Learning Roadmap', '3 مراحل · 12 أسبوع · 90 يوم')}${PHASES.map((p) => {
    const days = DAYS.filter((d) => d.phase === p.id); const done = days.filter((d) => isDone(s, d.day)).length;
    return card(`<div class="between wrap"><div><div class="tiny">Phase ${p.id} · Days ${p.days}</div><h2>${p.name}</h2>${ar(p.goal, 'small muted')}</div>${badge(`${done}/${days.length}`, 'green')}</div><div class="my">${progress((done / days.length) * 100)}</div>
      <div class="stack">${WEEKS.filter((w) => w.phase === p.id).map((w) => `<div><div class="small b mb">Week ${w.week}: ${esc(w.title)} <span dir="rtl" class="ar muted" style="font-weight:400">· ${esc(w.titleAr)}</span></div><div class="grid3">${w.days.map((n) => {
        const d = DAYS[n - 1]; const ok = isDone(s, n); const ready = hasContent(n) || d.kind !== 'lesson';
        return `<a href="#/lesson/${n}" class="daycell ${n === cd ? 'cur' : ''}"><span>${ok ? '✅' : ready ? '▶️' : '🔒'}</span><div class="grow"><div class="b trunc">Day ${n}: ${esc(d.titleEn)}</div><div class="tiny">${d.kind !== 'lesson' ? d.kind : dayTasksDone(s, n) + '/7 tasks'}</div></div></a>`; }).join('')}</div></div>`).join('')}</div>`);
  }).join('')}</div>`;
}

export function allLessons(root) {
  root.innerHTML = `<div class="stack">${H('All Lessons')}<div class="row gap wrap"><input class="txt grow" id="lq" placeholder="Search lessons…">
    ${select('lph', [[0, 'All phases'], [1, 'Phase 1'], [2, 'Phase 2'], [3, 'Phase 3']], 0)}${select('lst', [['all', 'All'], ['done', 'Completed'], ['todo', 'Not completed']], 'all')}</div><div id="llist"></div></div>`;
  const draw = () => {
    const q = document.getElementById('lq').value.toLowerCase(); const ph = +document.getElementById('lph').value; const st = document.getElementById('lst').value; const s = app.s;
    const list = DAYS.filter((d) => (!ph || d.phase === ph) && `${d.titleEn} ${d.titleAr} day ${d.day}`.toLowerCase().includes(q) && (st === 'all' || (st === 'done' ? isDone(s, d.day) : !isDone(s, d.day))));
    document.getElementById('llist').innerHTML = !list.length ? empty('No lessons match', 'جرّب كلمة بحث تانية') : `<div class="grid2">${list.map((d) => `<a href="#/lesson/${d.day}" class="card hov block"><div class="between"><span class="tiny b">DAY ${d.day} · Week ${d.week}</span>${isDone(s, d.day) ? badge('Done', 'green') : (hasContent(d.day) || d.kind !== 'lesson') ? badge(d.kind, 'gray') : badge('Content coming', 'orange')}</div><div class="b mt-s">${esc(d.titleEn)}</div>${ar(esc(d.titleAr), 'small muted')}</a>`).join('')}</div>`;
  };
  ['lq', 'lph', 'lst'].forEach((id) => document.getElementById(id).addEventListener('input', draw)); draw();
}

handlers.mark = (el) => { actions.toggleTask(Number(el.dataset.day), el.dataset.k); rerender(); };
handlers.ltask = (el) => { actions.toggleTask(Number(el.dataset.day), el.dataset.k); rerender(); };

export function lessonPage(root, params, q) {
  const day = Math.max(1, Math.min(90, Number(params.day) || 1)); const s = app.s; const meta = DAYS[day - 1]; const l = LESSONS[day]; const prog = s.days[day];
  const nav = `<div class="between">${day > 1 ? linkBtn('#/lesson/' + (day - 1), '‹ Day ' + (day - 1), 'ghost') : '<span></span>'}${day < 90 ? linkBtn('#/lesson/' + (day + 1), 'Day ' + (day + 1) + ' ›', 'ghost') : '<span></span>'}</div>`;
  const head = `${H(`Day ${day}: ${esc(meta.titleEn)}`, `Week ${meta.week} · ${esc(meta.weekTitle)}`)}${ar(esc(meta.titleAr), 'big-ar')}`;
  if (meta.kind !== 'lesson') {
    const wk = weekDays(meta.week).filter((d) => d.kind === 'lesson');
    root.innerHTML = `<div class="stack">${nav}${head}${card(`<h3>${meta.kind === 'exam' ? 'Phase exam' : meta.kind === 'revision' ? 'Revision day' : 'Assessment day'}</h3>${ar('اليوم ده مخصص للمراجعة والتقييم. الاختبار بيتجمّع من أسئلة الدروس اللي خلصتها. كل مهارة ليها وزن: Grammar 20% · Vocabulary 15% · Listening 15% · Reading 15% · Writing 15% · Speaking 20%. الكتابة والمحادثة بتتقيّم بنفسك بمعيار (Rubric) واضح، مش بتصحيح آلي.')}
      <div class="mt">${linkBtn('#/exam/' + day, prog?.completedAt ? 'Retake assessment' : 'Start assessment', 'gold')}</div>${prog?.completedAt ? '<div class="mt green">✅ Completed</div>' : ''}`)}
      ${card(`<h3>Review before you start</h3><ul class="plain">${wk.map((d) => `<li><a class="lnk" href="#/lesson/${d.day}">Day ${d.day}: ${esc(d.titleEn)}</a></li>`).join('') || '<li class="muted">—</li>'}</ul>`)}</div>`;
    return;
  }
  if (!l) { root.innerHTML = `<div class="stack">${nav}${head}${empty('Content for this day is not installed yet', 'الدرس ده لسه محتواه مش متضاف في النسخة دي.')}</div>`; return; }
  const doneN = TASKS.filter((t) => prog?.tasks?.[t.key]).length; const rel = RESOURCES.filter((r) => r.lessons.includes(day));
  const tab = q.tab || 'info';
  const tabs = [['info', 'Overview'], ...TASKS.map((t) => [t.key, t.label])];
  let body = '';
  switch (tab) {
    case 'grammar': body = l.grammar ? grammarBlock(l.grammar) : note(esc(l.languageFocusAr || '')); break;
    case 'vocab': body = vocabBlock(l.vocab); break;
    case 'listening': body = listeningBlock(l); break;
    case 'speaking': body = speakingBlock(l); break;
    case 'reading': body = readingBlock(l); break;
    case 'writing': body = writingBlock(l); break;
    case 'quiz': body = `<div class="stack">${note(`اختبار اليوم: ${l.quiz.length} أسئلة. الدرس بيتحسب مكتمل بعد حل الاختبار وإنهاء باقي المهام. تقدر تعيد المحاولة، وبيتحسب آخر نتيجة.`)}${quizHtml(l.quiz, { onFinish: (r) => { actions.addResult({ id: `q${day}-${Date.now()}`, kind: 'quiz', ref: `day-${day}`, day, at: new Date().toISOString(), percent: r.percent, bySkill: r.bySkill, wrong: r.wrong }, day); } })}</div>`; break;
    default: body = `<div class="stack">${card(`<h3>Learning Objectives</h3><ul class="bul" dir="auto">${l.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul><div class="row gap wrap mt">${badge('Level ' + l.level, 'gold')}${badge('~' + l.minutes + ' min', 'gray')}${l.related.map((r) => badge(esc(r), 'navy')).join('')}</div>`)}
      ${l.languageFocusAr && !l.grammar ? note(esc(l.languageFocusAr)) : ''}
      ${rel.length ? card(`<h3>Related resources</h3>${rel.map((r) => `<div><a class="lnk" target="_blank" rel="noopener" href="${esc(r.url)}">${esc(r.title)}</a> <span class="tiny">· ${esc(r.site)}</span></div>`).join('')}`) : ''}
      ${card(`<h3>Study plan (60 minutes)</h3><ul class="plain">${TASKS.map((t) => `<li class="row gap"><input type="checkbox" ${prog?.tasks?.[t.key] ? 'checked' : ''} ${t.key === 'quiz' ? 'disabled' : ''} data-change="ltask" data-day="${day}" data-k="${t.key}"><a href="#/lesson/${day}?tab=${t.key}" class="grow">${t.label} <span dir="rtl" class="ar tiny muted">· ${t.ar}</span></a><span class="tiny">${t.minutes} min</span></li>`).join('')}</ul>`)}</div>`;
  }
  const toggle = tab !== 'info' && tab !== 'quiz' ? `<div class="mt">${btn(prog?.tasks?.[tab] ? '✓ Completed (tap to undo)' : 'Mark this section as complete', { act: 'mark', variant: prog?.tasks?.[tab] ? 'gold' : 'primary', attrs: `data-day="${day}" data-k="${tab}"` })}</div>` : '';
  root.innerHTML = `<div class="stack">${nav}${head}<div><div class="between tiny"><span>${doneN}/${TASKS.length} tasks</span>${prog?.completedAt ? '<span class="green">Lesson completed ✓</span>' : ''}</div>${progress((doneN / TASKS.length) * 100)}</div>
    <div class="tabs">${tabs.map(([k, lb]) => `<a class="tab ${tab === k ? 'on' : ''}" href="#/lesson/${day}${k === 'info' ? '' : '?tab=' + k}">${lb}${k !== 'info' && prog?.tasks?.[k] ? ' ✓' : ''}</a>`).join('')}</div>${body}${toggle}</div>`;
}
