import { esc } from '../lib/util.js';
import { onHydrate, mountPoint, registry } from './ui.js';

const clean = (s) => s.toLowerCase().replace(/[.,!?;]/g, '').replace(/\s+/g, ' ').trim();
export function gradeOne(q, a) {
  if (q.type === 'mcq') return a === q.answer;
  if (q.type === 'fill') return typeof a === 'string' && q.answers.some((x) => clean(x) === clean(a));
  if (q.type === 'order') return Array.isArray(a) && clean(a.join(' ')) === clean(q.answer);
  if (q.type === 'match') { const m = a || {}; return q.pairs.every((p, i) => m[i] === p[1]); }
  return false;
}
const label = (q) => (q.type === 'order' ? q.answer : q.type === 'match' ? q.pairs.map((p) => p[0]).join(', ') : q.q);
const isAnswered = (a) => a !== undefined && a !== '' && !(Array.isArray(a) && a.length === 0) && !(a && typeof a === 'object' && !Array.isArray(a) && Object.keys(a).length === 0);

/** Mounts a self-contained quiz into `el`. onFinish gets {correct,total,percent,bySkill,wrong}. */
export function mountQuiz(el, questions, { onFinish = () => {}, finishLabel = 'Submit answers', allowRetry = true } = {}) {
  let ans = {}; let done = false;
  const right = questions.map((q) => (q.type === 'match' ? q.pairs.map((p) => p[1]).sort((a, b) => a.localeCompare(b, 'ar')) : []));
  const answered = () => questions.filter((_, i) => isAnswered(ans[i])).length;
  function render() {
    const score = done ? questions.filter((q, i) => gradeOne(q, ans[i])).length : 0;
    el.innerHTML = `<div class="stack">${questions.map((q, i) => {
      const ok = done && gradeOne(q, ans[i]);
      let body = '';
      if (q.type === 'mcq') body = `<div class="stack-s">${q.options.map((o, j) => `<label class="opt ${ans[i] === j ? 'sel' : ''} ${done && j === q.answer ? 'right' : ''}"><input type="radio" name="q${i}" data-q="${i}" data-v="${j}" ${ans[i] === j ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`;
      if (q.type === 'fill') body = `<input class="txt" data-q="${i}" data-fill="1" value="${esc(ans[i] || '')}" ${done ? 'disabled' : ''} placeholder="Type your answer">`;
      if (q.type === 'order') {
        const chosen = ans[i] || []; const rem = [...q.words]; chosen.forEach((w) => { const k = rem.indexOf(w); if (k >= 0) rem.splice(k, 1); });
        body = `<div class="dropzone">${chosen.map((w, k) => `<button type="button" class="chip chip-sel" data-q="${i}" data-rm="${k}" ${done ? 'disabled' : ''}>${esc(w)}</button>`).join('') || '<span class="muted">Tap the words below</span>'}</div><div>${rem.map((w) => `<button type="button" class="chip" data-q="${i}" data-add="${esc(w)}" ${done ? 'disabled' : ''}>${esc(w)}</button>`).join('')}</div>`;
      }
      if (q.type === 'match') body = `<div class="stack-s">${q.pairs.map((p, k) => `<div class="row"><span class="half b">${esc(p[0])}</span><select class="half" dir="auto" data-q="${i}" data-m="${k}" ${done ? 'disabled' : ''}><option value="">—</option>${right[i].map((r) => `<option value="${esc(r)}" ${((ans[i] || {})[k]) === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></div>`).join('')}</div>`;
      const correct = q.type === 'mcq' ? q.options[q.answer] : q.type === 'fill' ? q.answers[0] : q.type === 'order' ? q.answer : q.pairs.map((p) => `${p[0]} = ${p[1]}`).join(' | ');
      return `<div class="card ${done ? (ok ? 'ok' : 'bad') : ''}"><div class="between"><div class="b">${i + 1}. ${q.type === 'order' ? 'Put the words in order:' : q.type === 'match' ? 'Match the words:' : esc(q.q)}</div>${done ? `<span>${ok ? '✅' : '❌'}</span>` : ''}</div>${body}${done ? `<div class="note ${ok ? 'note-green' : 'note-orange'} mt" dir="auto">${ok ? '' : `<div class="b">Correct answer: ${esc(correct)}</div>`}${esc(q.why)}</div>` : ''}</div>`;
    }).join('')}${!done ? `<div class="row gap"><button type="button" class="btn btn-primary" data-submit ${answered() ? '' : 'disabled'}>${finishLabel}</button><span class="muted q-count">${answered()}/${questions.length} answered</span></div>`
      : `<div class="row gap wrap"><div class="b big">Score: ${score}/${questions.length} (${Math.round((score / questions.length) * 100)}%)</div>${allowRetry ? '<button type="button" class="btn btn-ghost" data-retry>Try again</button>' : ''}</div>`}</div>`;
  }
  const refreshCount = () => { const c = el.querySelector('.q-count'); if (c) c.textContent = `${answered()}/${questions.length} answered`; const b = el.querySelector('[data-submit]'); if (b) b.disabled = answered() === 0; };
  el.onclick = (e) => {
    const t = e.target.closest('button,input'); if (!t || done) { if (e.target.closest('[data-retry]')) { ans = {}; done = false; render(); } return; }
    if (t.dataset.rm !== undefined) { const i = +t.dataset.q; ans[i] = (ans[i] || []).filter((_, x) => x !== +t.dataset.rm); render(); }
    else if (t.dataset.add !== undefined) { const i = +t.dataset.q; ans[i] = [...(ans[i] || []), t.dataset.add]; render(); }
    else if (t.type === 'radio') { ans[+t.dataset.q] = +t.dataset.v; render(); }
    else if (t.hasAttribute('data-submit')) {
      const bySkill = {}; let c = 0; const wrong = [];
      questions.forEach((q, i) => { const ok = gradeOne(q, ans[i]); if (ok) c++; else wrong.push(label(q)); const k = q.skill || 'grammar'; bySkill[k] ??= { c: 0, t: 0 }; bySkill[k].t++; if (ok) bySkill[k].c++; });
      done = true; render(); onFinish({ correct: c, total: questions.length, percent: Math.round((c / questions.length) * 100), bySkill, wrong });
    }
  };
  el.oninput = (e) => { const t = e.target; if (t.dataset.fill) { ans[+t.dataset.q] = t.value; refreshCount(); } };
  el.onchange = (e) => { const t = e.target; if (t.dataset.m !== undefined) { const i = +t.dataset.q; ans[i] = { ...(ans[i] || {}), [t.dataset.m]: t.value }; refreshCount(); } };
  render();
}

/** HTML placeholder that becomes a quiz after hydrate(). */
export const quizHtml = (questions, opts = {}) => mountPoint('quiz', { questions, opts });
onHydrate('quiz', (el) => { const { questions, opts } = registry.get(el.dataset.key); mountQuiz(el, questions, opts); });
