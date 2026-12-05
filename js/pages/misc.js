import { esc } from '../lib/util.js';
import { app, actions } from '../lib/store.js';
import { firebaseConfigured, registerPush, vapidKey } from '../lib/firebase.js';
import { DAYS, RESOURCES, WEEKS } from '../data/index.js';
import { ACHIEVEMENTS, SKILLS, avgQuiz, bestStreak, completedCount, currentDay, curriculumWeekStats, skillScores, streak, totalHours, vocabMastered } from '../lib/stats.js';
import { card, ar, badge, btn, note, empty, H, stat, progress, barChart, select, handlers } from '../ui/ui.js';

export function tests(root) {
  const s = app.s; const exams = DAYS.filter((d) => d.kind !== 'lesson'); const best = (d) => { const r = s.results.filter((x) => x.kind === 'exam' && x.day === d); return r.length ? Math.max(...r.map((x) => x.percent)) : null; };
  const exRes = s.results.filter((r) => r.kind === 'exam');
  root.innerHTML = `<div class="stack-l">${H('Tests & Assessments', 'الدرجة النهائية: Grammar 20 · Vocab 15 · Listening 15 · Reading 15 · Writing 15 · Speaking 20')}<h2>Phase Exams (Day 30 / 60 / 90)</h2>
    <div class="grid3">${exams.filter((d) => d.kind === 'exam').map((d) => `<a href="#/lesson/${d.day}" class="card hov block"><div class="tiny">Day ${d.day}</div><div class="b">${esc(d.titleEn)}</div><div class="mt">${best(d.day) === null ? badge('Not taken', 'gray') : badge('Best ' + best(d.day) + '%', 'green')}</div></a>`).join('')}</div>
    <h2>Weekly tests, revisions &amp; assessments</h2><div class="grid2">${exams.filter((d) => d.kind !== 'exam').map((d) => `<a href="#/lesson/${d.day}" class="card hov block"><div class="between"><span class="tiny">Day ${d.day} · ${d.kind}</span>${best(d.day) !== null ? badge(best(d.day) + '%', 'green') : ''}</div><div class="b">${esc(d.titleEn)}</div></a>`).join('')}</div>
    <h2>Results history</h2>${!exRes.length ? empty('No exam results yet', 'لما تخلص أول اختبار هتلاقي نتيجته هنا.') : card(`<ul class="plain divide">${exRes.slice().reverse().map((r) => `<li class="between small"><span>Day ${r.day} · ${new Date(r.at).toLocaleDateString()}</span><b>${r.percent}%</b></li>`).join('')}</ul>`)}</div>`;
}

export function progress_(root) {
  const s = app.s; const sc = skillScores(s); const done = completedCount(s); const aq = avgQuiz(s);
  const ex = s.results.filter((r) => r.kind === 'exam' && [30, 60, 90].includes(r.day || 0)); const best = (d) => Math.max(0, ...ex.filter((r) => r.day === d).map((r) => r.percent));
  root.innerHTML = `<div class="stack-l">${H('My Progress')}<div class="grid4">${stat('Overall completion', Math.round((done / 90) * 100) + '%')}${stat('Current level', done < 30 ? 'A1' : 'See exams')}${stat('Total learning hours', totalHours(s).toFixed(1))}${stat('Lessons completed', done + '/90')}
    ${stat('Vocabulary mastered', vocabMastered(s))}${stat('Average quiz score', aq === null ? '—' : aq + '%')}${stat('Study streak', streak(s))}${stat('Current day', currentDay(s))}</div>
    ${note('مستواك الحقيقي بيتحدد من نتايج الاختبارات والتقييمات، مش من عدد الدروس. إنهاء 90 يوم لا يضمن B1، فاعتمد على امتحانات اليوم 30 و60 و90.')}
    <div class="grid2">${card(`<h2>Skill performance</h2><div class="stack-s">${SKILLS.map((k) => `<div><div class="between small cap"><span>${k}</span><span>${sc[k] === null ? 'No data yet' : sc[k] + '%'}</span></div>${progress(sc[k] ?? 0, 'navy')}</div>`).join('')}</div><p class="tiny mt">Writing و Speaking من التقييم الذاتي في الامتحانات فقط.</p>`)}
    ${card(`<h2>Phase assessments (Day 30 / 60 / 90)</h2>${barChart([30, 60, 90].map((d) => ({ label: 'Day ' + d, value: ex.some((r) => r.day === d) ? best(d) : null })), { max: 100, unit: '%' })}`)}</div></div>`;
}
export { progress_ as progress };

export function reports(root) {
  const s = app.s; const first = WEEKS.find((x) => x.days.some((d) => !s.days[d]?.completedAt))?.week ?? 1;
  root.innerHTML = `<div class="stack">${H('Weekly Reports', 'تقرير تلقائي من بياناتك الفعلية لكل أسبوع من المنهج')}${select('rw', WEEKS.map((x) => [x.week, `Week ${x.week}: ${x.title}`]), first)}<div id="rbody"></div>${note('التقرير بيعتمد على نتايج الـ quizzes والامتحانات المسجلة فقط.')}</div>`;
  const draw = () => {
    const w = +root.querySelector('#rw').value; const st = curriculumWeekStats(s, w); const avg = st.results.length ? Math.round(st.results.reduce((a, r) => a + r.percent, 0) / st.results.length) : null; const goal = WEEKS[w];
    const sec = (t, c) => card(`<h3>${t}</h3>${c}`);
    root.querySelector('#rbody').innerHTML = !st.completed.length && !st.results.length ? empty('No activity in this week yet', 'التقرير هيتملي أول ما تخلص دروس الأسبوع ده.') : `<div class="grid2">
      ${sec('What I learned', `<ul class="bul">${st.completed.map((d) => `<li>Day ${d}: ${esc(DAYS[d - 1].titleEn)}</li>`).join('')}</ul>`)}${sec('Completed lessons', `${st.completed.length} / ${st.days.length}`)}
      ${sec('New vocabulary', `<div class="small">${esc(st.newWords.slice(0, 60).join(' · ') || '—')}</div>`)}${sec('Quiz results', avg === null ? 'No quizzes yet' : `Average ${avg}% across ${st.results.length} results`)}
      ${sec('Weak areas', `<div class="cap">${esc(st.weak.join(', ') || 'None detected (or not enough data)')}</div>`)}${sec('Areas of improvement', `<div class="cap">${st.strong.length ? 'Strong: ' + esc(st.strong.join(', ')) + '.' : ''} ${st.weak.length ? 'Review: ' + esc(st.weak.join(', ')) + '.' : 'Keep your pace.'}</div>`)}
      ${sec("Next week's goals", `<div dir="auto">${goal ? `Week ${goal.week}: ${esc(goal.title)} (Days ${goal.days[0]}–${goal.days[goal.days.length - 1]}). خلّص الدروس كلها واحصل على 70%+ في الاختبارات.` : 'Final exam and learning report.'}</div>`)}</div>`;
  };
  root.querySelector('#rw').addEventListener('change', draw); draw();
}

export function achievements(root) {
  const s = app.s;
  root.innerHTML = `<div class="stack">${H('Achievements & Learning Streak')}<div class="grid2">${card(`<div class="row gap"><span class="huge">🔥</span><div><div class="stat-v">${streak(s)}</div><div class="tiny">Current streak (days)</div></div></div>`)}${card(`<div class="row gap"><span class="huge">🏆</span><div><div class="stat-v">${bestStreak(s)}</div><div class="tiny">Best streak</div></div></div>`)}</div>
    <div class="grid3">${ACHIEVEMENTS.map((a) => { const ok = s.achievements.includes(a.id); return card(`<div class="huge">${ok ? '🏆' : '🔒'}</div><div class="b">${a.title}</div>${ar(a.ar, 'small muted')}`, ok ? 'gold-b' : 'dim'); }).join('')}</div></div>`;
}

const RCATS = ['All', 'Grammar', 'Listening', 'Speaking', 'Pronunciation', 'Business English', 'Hospitality English', 'Learning & Development'];
export function resources(root) {
  root.innerHTML = `<div class="stack">${H('Video & Resources Library', 'روابط رسمية اتأكدنا إنها بتفتح. مدة الفيديو والـ Transcript مش مذكورة لأننا ما أكدناهاش')}${note('كل لينك هنا اتفتح فعلًا وقت البناء (HTTP 200). الربط بالدروس على مستوى الموضوع. لو لقيت لينك اتغير، قول علشان نحدّثه.')}
    <div class="tabs" id="rc">${RCATS.map((c) => `<button class="tab ${c === 'All' ? 'on' : ''}" data-c="${c}">${c}</button>`).join('')}</div><div id="rl"></div></div>`;
  let cat = 'All';
  const draw = () => {
    const list = RESOURCES.filter((r) => cat === 'All' || r.category === cat);
    root.querySelector('#rl').innerHTML = !list.length ? empty('No resources in this category yet') : `<div class="grid2">${list.map((r) => card(`<div class="between"><div class="b">${esc(r.title)}</div>${badge(esc(r.level), 'gray')}</div><div class="small muted">${esc(r.site)}</div><p class="small" dir="auto">${esc(r.objective)}</p>
      <div class="tiny">Related: ${r.lessons.map((d) => `Day ${d} (${esc(DAYS[d - 1].titleEn)})`).join(' · ')} · Duration: not verified</div>
      <div class="row gap mt"><a href="${esc(r.url)}" target="_blank" rel="noopener" class="btn btn-primary">Open</a><label class="row gap small"><input type="checkbox" data-change="rdone" data-id="${esc(r.id)}" ${app.s.resources?.[r.id] ? 'checked' : ''}>Completed</label></div>`)).join('')}</div>`;
  };
  root.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => { cat = b.dataset.c; root.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); draw(); })); draw();
}
handlers.rdone = (el) => actions.setResource(el.dataset.id, el.checked);

export function tutor(root) {
  const msgs = []; let enabled = null; let busy = false;
  const level = () => { const c = completedCount(app.s); return c < 20 ? 'A1' : c < 45 ? 'A1+/A2' : c < 70 ? 'A2' : 'A2+/B1-'; };
  const STARTERS = ['Explain verb to be in Arabic and English', 'Correct my sentence: She are a manager', 'Role play: I am a guest at check-in', 'Give me 5 hotel words with Arabic', 'Check my email: Dear Mr Adam, please find attached the report'];
  const draw = () => {
    root.innerHTML = `<div class="stack">${H('My English Tutor', `مدرس شخصي يشرح بالعربي والإنجليزي · مستواك الحالي للمدرس: ${level()}`)}
      ${enabled === false ? note('خدمة المدرس الذكي مش مفعّلة. هي اختيارية: تحتاج Vercel Serverless Function ومفتاح AI_API_KEY في Environment Variables (خطوات في README). باقي الموقع شغال من غيرها. وقتها الحاجات دي متاحة: Grammar Academy، القاموس، والـ Practice Center.', 'orange') : ''}
      ${card(`<div class="chatbox" id="cb">${!msgs.length ? `<div><p class="small muted">ابدأ بسؤال:</p>${STARTERS.map((x) => `<button class="chip" data-s="${esc(x)}" ${enabled ? '' : 'disabled'}>${esc(x)}</button>`).join('')}</div>` : ''}${msgs.map((m) => `<div class="msg ${m.role}" dir="auto">${esc(m.content)}</div>`).join('')}${busy ? '<div class="muted small">typing…</div>' : ''}</div>
        <form class="row gap mt" id="cf"><input class="txt grow" id="ci" ${enabled ? '' : 'disabled'} placeholder="${enabled ? 'Ask or write in English / Arabic…' : 'Tutor is not configured'}"><button class="btn btn-primary" type="submit" ${!enabled || busy ? 'disabled' : ''}>Send</button></form>`)}</div>`;
    const cb = root.querySelector('#cb'); cb.scrollTop = cb.scrollHeight;
    root.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => send(b.dataset.s)));
    root.querySelector('#cf').addEventListener('submit', (e) => { e.preventDefault(); const i = root.querySelector('#ci'); send(i.value); });
  };
  const send = async (t) => {
    if (!t.trim() || busy) return; msgs.push({ role: 'user', content: t }); busy = true; draw();
    try {
      const r = await fetch('/api/tutor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: msgs.slice(-12), level: level(), day: currentDay(app.s) }) }); const j = await r.json();
      msgs.push({ role: 'assistant', content: r.ok ? j.reply : `⚠️ ${j.error || 'Tutor error'}` });
    } catch (e) { msgs.push({ role: 'assistant', content: '⚠️ مقدرتش أوصل للخدمة. تأكد إن الموقع منشور على Vercel وإن متغير AI_API_KEY متضاف (شوف README).' }); }
    busy = false; draw();
  };
  draw(); fetch('/api/tutor').then((r) => r.json()).then((j) => { enabled = !!j.enabled; }).catch(() => { enabled = false; }).finally(() => { if (!msgs.length) draw(); });
}

function ics(time, day, title) {
  const [h, m] = time.split(':'); const d = new Date(); const p = (n) => String(n).padStart(2, '0'); const dt = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${h}${m}00`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EN90//EN', 'BEGIN:VEVENT', 'UID:en90-daily@academy', `DTSTAMP:${dt}`, `DTSTART:${dt}`, 'DURATION:PT1H', 'RRULE:FREQ=DAILY', `SUMMARY:English study - Day ${day}: ${title}`, 'BEGIN:VALARM', 'TRIGGER:-PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Time to learn English!', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
export function settings(root) {
  const st = app.s.settings; const cd = currentDay(app.s);
  root.innerHTML = `<div class="stack">${H('Settings & Notifications')}${card(`<div class="stack"><h2>Daily reminder</h2>
    <label class="between"><span>Daily study time</span><input type="time" value="${st.studyTime}" data-change="set-time"></label>
    <label class="between"><span>In-app reminders</span><input type="checkbox" ${st.reminders ? 'checked' : ''} data-change="set-rem"></label>
    <label class="between"><span>Weekly review reminder</span><input type="checkbox" ${st.weeklyReminder ? 'checked' : ''} data-change="set-wk"></label>
    <label class="between"><span>Program start date</span><input type="date" value="${st.startDate}" data-change="set-start"></label>
    <div class="row gap wrap">${btn(st.push ? 'Push enabled ✓ (re-register)' : 'Enable Push notifications', { act: 'push-on' })}${st.push ? btn('Disable Push', { act: 'push-off', variant: 'ghost' }) : ''}${btn('Send test notification', { act: 'push-test', variant: 'ghost' })}${btn('Download calendar reminder (.ics)', { act: 'ics', variant: 'ghost' })}</div>
    <div id="smsg"></div>${note('الإشعارات والموقع مقفول بتشتغل بس لو: Firebase + VAPID key + Vercel Cron اتظبطوا (README). من غيرهم استخدم تذكير التقويم (.ics) على موبايلك. التذكير داخل الموقع بيظهر لما الموقع يكون مفتوح.')}</div>`)}
    ${card(`<div class="stack-s"><h2>Account &amp; data</h2><div class="small">Mode: ${firebaseConfigured ? `Cloud sync (${esc(app.user?.email ?? 'not signed in')})` : 'Local only (Firebase not configured)'}</div>
    ${!firebaseConfigured ? note('Firebase مش مفعّل: افتح ملف js/firebase-config.js وحط بيانات مشروعك (README الخطوة 4).', 'orange') : ''}${btn('Reset all progress', { act: 'reset', variant: 'danger' })}</div>`)}</div>`;
}
const msg = (t) => { const e = document.getElementById('smsg'); if (e) e.innerHTML = note(esc(t), 'orange'); };
handlers['set-time'] = (el) => actions.setSettings({ studyTime: el.value });
handlers['set-rem'] = (el) => actions.setSettings({ reminders: el.checked });
handlers['set-wk'] = (el) => actions.setSettings({ weeklyReminder: el.checked });
handlers['set-start'] = (el) => el.value && actions.setSettings({ startDate: el.value });
handlers.reset = () => actions.resetAll();
handlers.ics = () => { const b = new Blob([ics(app.s.settings.studyTime, currentDay(app.s), DAYS[currentDay(app.s) - 1].titleEn)], { type: 'text/calendar' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'english-study-reminder.ics'; a.click(); };
handlers['push-off'] = () => { actions.setSettings({ push: false, fcmToken: null }); msg('تم إيقاف Push.'); };
handlers['push-test'] = () => { const cd = currentDay(app.s); actions.notify(`Time to learn English! Your Day ${cd} lesson is waiting for you.`); if ('Notification' in window && Notification.permission === 'granted') new Notification('Time to learn English!', { body: `Your Day ${cd} lesson is waiting for you.` }); msg('اتبعت تنبيه تجريبي داخل الموقع (والمتصفح لو الإذن مفعّل).'); };
handlers['push-on'] = async () => {
  if (!('Notification' in window)) return msg('المتصفح ده مش بيدعم الإشعارات.');
  const p = await Notification.requestPermission(); if (p !== 'granted') return msg('الإذن اترفض. فعّله من إعدادات المتصفح للموقع.');
  if (!firebaseConfigured || !app.user) return msg('الإشعارات في الخلفية محتاجة Firebase مفعّل وتسجيل دخول. الإشعارات داخل الموقع شغالة.');
  try { const tok = await registerPush(); if (!tok) return msg('ناقص VAPID_KEY في js/firebase-config.js أو المتصفح مش بيدعم FCM. شوف README الخطوة الخاصة بالإشعارات.'); actions.setSettings({ push: true, fcmToken: tok }); msg('تم تفعيل Push. هتوصلك التذكيرات حتى والموقع مقفول، بشرط تفعيل الدالة المجدولة على Vercel.'); } catch (e) { msg('فشل التفعيل: ' + e.message); }
};
