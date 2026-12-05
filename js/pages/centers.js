import { esc, stripAlt, today } from '../lib/util.js';
import { app, actions } from '../lib/store.js';
import { DICTIONARY, LESSONS } from '../data/index.js';
import { card, ar, btn, note, empty, H, say, select, handlers } from '../ui/ui.js';
import { quizHtml } from '../ui/quiz.js';
import { listeningBlock, readingBlock, speakingBlock, writingBlock } from '../ui/sections.js';
import { hydrate } from '../ui/ui.js';

const TITLES = { listening: ['Listening Center', 'كل نصوص الاستماع حسب الدرس (صوت مولّد + أسئلة)'], speaking: ['Speaking Center', 'محادثات وتسجيل ومقارنة'], reading: ['Reading Center', 'نصوص قراءة مع ترجمة وأسئلة'], writing: ['Writing Center', 'تمارين كتابة مع نماذج إجابة'] };
const BLOCK = { listening: listeningBlock, speaking: speakingBlock, reading: readingBlock, writing: writingBlock };
const daysList = () => Object.keys(LESSONS).map(Number).sort((a, b) => a - b);

export function skillCenter(root, skill) {
  const days = daysList(); if (!days.length) { root.innerHTML = empty('No lessons installed'); return; }
  root.innerHTML = `<div class="stack">${H(TITLES[skill][0], TITLES[skill][1])}${select('sd', days.map((d) => [d, `Day ${d}: ${LESSONS[d].titleEn}`]), days[0], 'class="wide"')}<div id="sbody"></div>
    <div class="row gap"><button class="btn btn-primary" id="smark"></button><a class="lnk small" id="slink"></a></div></div>`;
  const draw = () => {
    const d = +root.querySelector('#sd').value; const b = root.querySelector('#sbody'); b.innerHTML = BLOCK[skill](LESSONS[d]); hydrate(b);
    const m = root.querySelector('#smark'); m.textContent = `Mark ${skill} done for Day ${d}`; m.onclick = () => { actions.toggleTask(d, skill, true); m.textContent = '✓ Marked'; };
    const l = root.querySelector('#slink'); l.href = `#/lesson/${d}`; l.textContent = 'Open full lesson';
  };
  root.querySelector('#sd').addEventListener('change', draw); draw();
}

export function practice(root) {
  const days = daysList(); const tabs = ['Grammar', 'Flashcards', 'Matching & Fill', 'Listening', 'Speaking', 'Writing']; let tab = 'Grammar';
  root.innerHTML = `<div class="stack">${H('Practice Center', 'تدريب حر. مش بيأثر على نتايج الاختبارات اليومية')}<div class="tabs">${tabs.map((t) => `<button class="tab ${t === tab ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div>
    <div id="psel">${select('pd', days.map((d) => [d, `Day ${d}: ${LESSONS[d].titleEn}`]), days[0])}</div><div id="pbody"></div></div>`;
  const draw = () => {
    root.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === tab)); root.querySelector('#psel').hidden = tab === 'Flashcards';
    const d = +root.querySelector('#pd').value; const l = LESSONS[d]; const b = root.querySelector('#pbody');
    if (tab === 'Flashcards') { flash(b); return; }
    if (tab === 'Grammar') b.innerHTML = quizHtml(l.quiz.filter((q) => q.skill !== 'vocabulary'));
    if (tab === 'Matching & Fill') b.innerHTML = quizHtml([...l.quiz.filter((q) => q.skill === 'vocabulary' || q.type === 'match' || q.type === 'fill'), ...l.reading.questions.filter((q) => q.type === 'fill')]);
    if (tab === 'Listening') b.innerHTML = listeningBlock(l); if (tab === 'Speaking') b.innerHTML = speakingBlock(l); if (tab === 'Writing') b.innerHTML = writingBlock(l);
    hydrate(b);
  };
  root.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.t; draw(); })); root.querySelector('#pd').addEventListener('change', draw); draw();
}
function flash(b) {
  const s = app.s; const due = DICTIONARY.filter((x) => s.vocab[x.id]?.saved && s.vocab[x.id].due <= today()); const extra = DICTIONARY.filter((x) => !s.vocab[x.id]?.saved).slice(0, 10);
  const deck = due.length ? due : extra; let i = 0, flip = false;
  const draw = () => {
    const c = deck[i]; if (!c) { b.innerHTML = empty('Deck finished 🎉', 'خلّصت كل كروت النهارده. ارجع بكره للمراجعة.'); return; }
    b.innerHTML = `<div class="stack narrow">${note(`${due.length ? `${due.length} كلمة مستحقة للمراجعة (Spaced Repetition).` : 'مفيش كلمات مستحقة. ده كورس كلمات جديدة من القاموس.'} كارت ${i + 1}/${deck.length}`)}
      ${card(`<div class="center flipcard" data-flip><div class="big-w">${esc(c.en)}</div><div class="tiny">/${esc(c.pron)}/</div>${flip ? `<div dir="rtl" class="ar big-ar mt">${esc(c.ar)}<div class="small it muted" dir="ltr">${esc(c.example)}</div></div>` : '<div class="muted small mt">Tap to flip</div>'}</div><div class="center">${say(stripAlt(c.en), 'Listen')}</div>`)}
      <div class="row gap"><button class="btn btn-danger" data-no ${flip ? '' : 'disabled'}>Again</button><button class="btn btn-primary" data-yes ${flip ? '' : 'disabled'}>I knew it</button></div></div>`;
    b.querySelector('[data-flip]').onclick = () => { flip = !flip; draw(); };
    const next = (ok) => { actions.vocabReview(c.id, ok); flip = false; i++; draw(); };
    b.querySelector('[data-no]').onclick = () => next(false); b.querySelector('[data-yes]').onclick = () => next(true);
  };
  draw();
}
