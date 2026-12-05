import { esc, today, addDays } from '../lib/util.js';
import { app, actions } from '../lib/store.js';
import { DAYS, LESSONS, PHASES, hasContent } from '../data/index.js';
import { TASKS, avgQuiz, behindBy, completedCount, currentDay, lastStudied, streak, taskProgress, totalHours, vocabMastered, vocabSaved, skillScores } from '../lib/stats.js';
import { card, ar, badge, linkBtn, note, progress, stat, barChart, handlers } from '../ui/ui.js';
import { rerender } from '../ui/router.js';

handlers.dtask = (el) => { actions.toggleTask(Number(el.dataset.day), el.dataset.k); rerender(); };

export default function dashboard(root) {
  const s = app.s; const cd = currentDay(s); const meta = DAYS[cd - 1]; const done = completedCount(s); const phase = PHASES[meta.phase - 1]; const ls = lastStudied(s);
  const dp = s.days[cd]; const behind = behindBy(s); const aq = avgQuiz(s); const sc = skillScores(s);
  const week = Array.from({ length: 7 }, (_, i) => { const d = addDays(today(), i - 6); return { label: d.slice(5), value: Math.round(s.sessions[d] ?? 0) }; });
  const monthly = [0, 1, 2, 3].map((i) => { const from = addDays(today(), -(27 - i * 7)); const to = addDays(today(), -(21 - i * 7)); const mins = Object.entries(s.sessions).filter(([d]) => d >= from && d <= to).reduce((a, [, m]) => a + m, 0); return { label: `W${i + 1}`, value: +(mins / 60).toFixed(1) }; });
  const level = done < 30 ? 'A1 (Foundations)' : done < 60 ? 'A1+ / A2 (in progress)' : 'A2+ (in progress)';
  const name = app.user?.displayName ? `, ${esc(app.user.displayName.split(' ')[0])}` : '';
  const tasks = !hasContent(cd) && meta.kind === 'lesson' ? note('محتوى اليوم ده لسه مش متضاف في النسخة دي.', 'orange')
    : meta.kind !== 'lesson' ? `<p dir="auto" class="small">النهارده يوم ${meta.kind === 'revision' ? 'مراجعة' : 'تقييم'}: ${esc(meta.titleAr)}</p><div class="mt">${linkBtn('#/lesson/' + cd, 'Open')}</div>`
      : `<ul class="plain">${TASKS.map((t, i) => `<li class="row gap"><input id="t-${t.key}" type="checkbox" ${dp?.tasks?.[t.key] ? 'checked' : ''} ${t.key === 'quiz' ? 'disabled' : ''} data-change="dtask" data-day="${cd}" data-k="${t.key}"><label for="t-${t.key}" class="grow">${i + 1}. ${t.label} <span class="tiny">· ${t.minutes} min</span></label><a href="#/lesson/${cd}?tab=${t.key}" class="lnk small">Open</a></li>`).join('')}</ul>`;
  root.innerHTML = `<div class="stack-l">
    <div class="card hero"><div class="gold-l small">Welcome Back${name} 👋</div><div class="hero-t">Day ${cd}: ${esc(meta.titleEn)}</div>${ar(esc(meta.titleAr), 'hero-ar')}
      <div class="row gap wrap mt">${badge('Level: ' + level, 'gold')}${badge('Week ' + meta.week, 'gold')}${badge(`Phase ${meta.phase}: ${phase.name}`, 'gold')}</div>
      <div class="row gap wrap mt">${linkBtn('#/lesson/' + cd, dp ? 'Continue Learning' : 'Start Day ' + cd, 'gold')}${ls && ls !== cd ? linkBtn('#/lesson/' + ls, 'Last studied: Day ' + ls, 'ghost', 'on-dark') : ''}</div></div>
    ${behind > 0 ? note(`أنت متأخر ${behind} درس عن الخطة (6 أيام مذاكرة في الأسبوع). خد درسين النهارده أو راجع تاريخ البداية من Settings.`, 'orange') : ''}
    <div class="grid5">${stat('Overall completion', Math.round((done / 90) * 100) + '%')}${stat('Completed lessons', done)}${stat('Remaining lessons', 90 - done)}${stat('Study hours', totalHours(s).toFixed(1))}${stat('Vocabulary saved / mastered', `${vocabSaved(s)} / ${vocabMastered(s)}`)}
      ${stat('Average quiz score', aq === null ? '—' : aq + '%')}${stat('Listening progress', taskProgress(s, 'listening') + '%')}${stat('Speaking progress', taskProgress(s, 'speaking') + '%')}${stat('Writing progress', taskProgress(s, 'writing') + '%')}${stat('Current streak', streak(s) + ' 🔥')}</div>
    ${card(`<div class="between small"><span>90-day journey</span><span>${done}/90</span></div>${progress((done / 90) * 100)}`)}
    <div class="grid2">
      ${card(`<h2>Today's Learning Tasks (Day ${cd})</h2>${tasks}<p class="tiny mt">درس اليوم بيتحسب مكتمل لما تخلص كل المهام وتحل الاختبار اليومي.</p>`)}
      ${card(`<h2>Study minutes (last 7 days)</h2>${barChart(week)}`)}
      ${card(`<h2>Study hours (last 4 weeks)</h2>${barChart(monthly, { unit: 'h' })}`)}
      ${card(`<h2>Skills (from real quiz &amp; exam results)</h2><div class="stack-s">${Object.entries(sc).map(([k, v]) => `<div><div class="between small cap"><span>${k}</span><span>${v === null ? 'No data yet' : v + '%'}</span></div>${progress(v ?? 0, 'navy')}</div>`).join('')}</div>`)}
    </div><p class="tiny muted">${Object.keys(LESSONS).length} lessons with full content are installed in this build.</p></div>`;
}
