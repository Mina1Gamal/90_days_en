import { esc, stripAlt } from '../lib/util.js';
import { app, actions } from '../lib/store.js';
import { card, ar, note, badge, btn, say, handlers, onHydrate, mountPoint, registry, reg } from './ui.js';
import { quizHtml, mountQuiz } from './quiz.js';
import { compareText, listen, speakLines, sttSupported, stopSpeaking, ttsSupported } from '../lib/speech.js';

export function grammarBlock(g) {
  const list = (arr) => `<ul class="plain">${arr.map((x) => `<li class="between"><span>${esc(x)}</span>${say(x)}</li>`).join('')}</ul>`;
  return `<div class="stack">
    ${card(`<h3>${esc(g.titleAr)}</h3>${ar(esc(g.explAr))}<div class="subbox mt"><div class="tiny">Explanation in English</div><p>${esc(g.explEn)}</p></div>`)}
    ${card(`<h3>Grammar Rules</h3><ul class="bul">${g.rules.map((r) => `<li dir="auto">${esc(r)}</li>`).join('')}</ul><div class="mt">${badge('Sentence structure', 'gold')} <code>${esc(g.structure)}</code></div>`)}
    <div class="grid3">${card(`<h4>Positive ✔</h4>${list(g.positive)}`)}${card(`<h4>Negative ✘</h4>${list(g.negative)}`)}${card(`<h4>Questions ?</h4>${list(g.questions)}`)}</div>
    ${card(`<h3>Common Mistakes</h3><div class="stack-s">${g.mistakes.map((m) => `<div class="subbox"><div class="wrong">${esc(m.wrong)}</div><div class="rightt">${esc(m.right)}</div>${ar(esc(m.noteAr), 'small')}</div>`).join('')}</div>`)}
    ${card(`<h3>Examples from the Hotel &amp; Business Environment</h3>${list(g.hotel)}`)}</div>`;
}

export function vocabBlock(items) {
  const k = reg(items);
  const rows = items.map((v) => { const id = v.en.toLowerCase(); const st = app.s.vocab[id]; return `<tr><td class="b">${esc(v.en)} ${say(stripAlt(v.en))}</td><td class="muted">${esc(v.pron)}</td><td dir="rtl">${esc(v.ar)}</td><td>${esc(v.example)} ${say(v.example)}</td><td class="muted">${esc(v.syn || '—')}</td><td>${btn(st?.saved ? 'Saved ✓' : 'Add to My Vocabulary', { act: 'vsave', variant: st?.saved ? 'gold' : 'ghost', attrs: `data-id="${esc(id)}"` })}</td></tr>`; }).join('');
  return `<div class="stack"><div class="card scroll-x"><table class="tbl"><thead><tr><th>Word</th><th>Pronunciation</th><th>Arabic</th><th>Example</th><th>Synonym</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="row gap">${btn('Add all to My Vocabulary', { act: 'vsaveall', variant: 'ghost', attrs: `data-key="${k}"` })}${btn('Vocabulary Review (quick)', { act: 'vreview', attrs: `data-key="${k}"` })}</div><div id="vreview-box"></div></div>`;
}
handlers.vsave = (el) => { const id = el.dataset.id; const on = !app.s.vocab[id]?.saved; actions.vocabAct(id, { saved: on }); el.textContent = on ? 'Saved ✓' : 'Add to My Vocabulary'; el.className = `btn btn-${on ? 'gold' : 'ghost'}`; };
handlers.vsaveall = (el) => { registry.get(el.dataset.key).forEach((v) => actions.vocabAct(v.en.toLowerCase(), { saved: true })); document.querySelectorAll('[data-act="vsave"]').forEach((b) => { b.textContent = 'Saved ✓'; b.className = 'btn btn-gold'; }); };
handlers.vreview = (el) => {
  const box = document.getElementById('vreview-box'); if (box.innerHTML) { box.innerHTML = ''; return; }
  const items = registry.get(el.dataset.key);
  const qs = items.slice(0, 8).map((v) => { const opts = [v.ar, ...items.filter((x) => x.en !== v.en).slice(0, 2).map((x) => x.ar)].sort(); return { type: 'mcq', q: `What does "${v.en}" mean?`, options: opts, answer: opts.indexOf(v.ar), why: `${v.en} = ${v.ar}`, skill: 'vocabulary' }; });
  mountQuiz(box, qs, { finishLabel: 'Check' });
};

export function listeningBlock(l) {
  const k = reg(l.listening.script.map((x) => x.replace(/^[^:]+:\s*/, '')));
  return `<div class="stack">${card(`<div class="row gap wrap">${badge('Original script', 'gold')}${badge('Level ' + l.level, 'gray')}</div><div class="mt">${note(esc(l.listening.note))}</div>
    <div class="row gap wrap mt">${ttsSupported ? `${btn('▶ Play audio', { act: 'lplay', attrs: `data-key="${k}"` })}${btn('■ Stop', { act: 'lstop', variant: 'danger', attrs: 'hidden' })}<label class="small">Speed <select class="lrate"><option value="0.65">Slow</option><option value="0.85" selected>Normal</option><option value="1">Fast</option></select></label>` : note('متصفحك مش بيدعم الصوت (Text-to-Speech). افتح الموقع من Chrome أو Edge أو Safari.', 'orange')}
    ${btn('Show transcript', { act: 'toggle', variant: 'ghost', attrs: `data-target="#tr-${k}" data-on="Hide transcript" data-off="Show transcript"` })}</div>
    <div id="tr-${k}" hidden class="subbox mt">${l.listening.script.map((x) => `<div>${esc(x)}</div>`).join('')}</div>`)}
    <h3>Comprehension Questions</h3>${quizHtml(l.listening.questions, { finishLabel: 'Check answers' })}</div>`;
}
handlers.lplay = (el) => {
  const wrap = el.closest('.card'); const rate = Number(wrap.querySelector('.lrate').value); const stop = wrap.querySelector('[data-act="lstop"]');
  el.hidden = true; stop.hidden = false; speakLines(registry.get(el.dataset.key), rate, () => { el.hidden = false; stop.hidden = true; });
};
handlers.lstop = (el) => { stopSpeaking(); const wrap = el.closest('.card'); el.hidden = true; wrap.querySelector('[data-act="lplay"]').hidden = false; };
handlers.playdialog = (el) => speakLines(registry.get(el.dataset.key), 0.85);

// ---- recorder (microphone + browser speech-to-text word matching) ----
export const recorderHtml = (target) => mountPoint('recorder', { target });
onHydrate('recorder', (el) => {
  const { target } = registry.get(el.dataset.key); let rec = false, mr = null, stopStt = () => {}, url = '', heard = '', err = '';
  const render = () => {
    const cmp = heard ? compareText(target, heard) : null;
    el.innerHTML = `<div class="subbox"><div class="between"><div class="b" dir="auto">${esc(target)}</div>${say(target, 'Model')}</div>
      <div class="row gap wrap mt">${!rec ? '<button type="button" class="btn btn-primary" data-rec>🎤 Record</button>' : '<button type="button" class="btn btn-danger" data-stop>■ Stop</button>'}${url ? `<audio controls src="${url}"></audio>` : ''}</div>
      ${err ? `<div class="mt">${note(esc(err), 'orange')}</div>` : ''}${!sttSupported ? '<div class="tiny mt">المتصفح ده مفيهوش Speech-to-Text. التسجيل شغال وتقدر تسمع نفسك وتقارن بالنموذج.</div>' : ''}
      ${cmp ? `<div class="small mt"><div>We heard: <i>${esc(heard)}</i></div><div class="mt">${cmp.words.map((w) => `<span class="w ${w.ok ? 'w-ok' : 'w-bad'}">${esc(w.w)}</span>`).join(' ')}</div><div class="tiny mt">Word match: ${cmp.percent}%. ده تطابق كلمات فقط، مش تقييم للنطق. اسمع نفسك وقارن بالنموذج.</div></div>` : ''}</div>`;
  };
  el.onclick = async (e) => {
    if (e.target.closest('[data-rec]')) {
      err = ''; heard = ''; url = '';
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); const chunks = [];
        mr = new MediaRecorder(stream); mr.ondataavailable = (ev) => chunks.push(ev.data);
        mr.onstop = () => { url = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })); stream.getTracks().forEach((t) => t.stop()); render(); };
        mr.start(); rec = true;
        if (sttSupported) stopStt = listen((t) => { heard = t; render(); }, () => {});
      } catch (x) { err = 'مقدرناش نفتح الميكروفون. اسمح للموقع باستخدام الميكروفون من إعدادات المتصفح.'; }
      render();
    } else if (e.target.closest('[data-stop]')) { if (mr && mr.state === 'recording') mr.stop(); stopStt(); rec = false; render(); }
  };
  render();
});

export function speakingBlock(l) {
  const sp = l.speaking; const k = reg(sp.dialogue.map((d) => d.line));
  return `<div class="stack">
    ${card(`<h3>Conversation Example</h3><div class="stack-s">${sp.dialogue.map((d) => `<div class="between"><span><b>${esc(d.who)}:</b> ${esc(d.line)}</span>${say(d.line)}</div>`).join('')}</div><div class="mt">${btn('▶ Play whole conversation', { act: 'playdialog', variant: 'ghost', attrs: `data-key="${k}"` })}</div>`)}
    ${card(`<h3>Role Play</h3>${ar(esc(sp.roleplay))}`)}
    ${card(`<h3>Question &amp; Answer</h3><ul class="plain">${sp.qa.map((x) => `<li><div class="b">${esc(x.q)} ${say(x.q)}</div><div class="muted">Model: ${esc(x.model)}</div></li>`).join('')}</ul>`)}
    ${card(`<h3>Pronunciation Practice</h3><div class="stack-s">${sp.pronunciation.map((w) => recorderHtml(w)).join('')}</div>`)}
    ${card(`<h3>Speaking Challenge</h3>${ar(esc(sp.challenge))}<div class="mt">${recorderHtml(sp.qa[0]?.model || sp.dialogue[0].line)}</div>`)}
    ${card(`<h3>Practical Situations</h3><ul class="bul">${sp.situations.map((x) => `<li dir="auto">${esc(x)}</li>`).join('')}</ul>`)}</div>`;
}

export function readingBlock(l) {
  const r = l.reading; const id = 'ar' + reg(r);
  return `<div class="stack">${card(`<h3>${esc(r.title)}</h3><p class="read">${esc(r.text)}</p><div class="row gap wrap">${say(r.text, 'Listen')}${btn('Arabic translation', { act: 'toggle', variant: 'ghost', attrs: `data-target="#${id}" data-on="Hide Arabic translation" data-off="Arabic translation"` })}</div>
    <div id="${id}" hidden class="subbox mt">${ar(esc(r.ar))}</div><div class="row gap wrap mt"><span class="muted small">New vocabulary:</span>${r.vocab.map((v) => badge(esc(v), 'gold')).join('')}</div>`)}
    <h3>Reading Comprehension</h3>${quizHtml(r.questions, { finishLabel: 'Check answers' })}</div>`;
}

export function writingBlock(l) {
  return `<div class="stack">${l.writing.map((w, i) => { const id = 'wm' + reg(w); return card(`<div class="b">Task ${i + 1}: ${esc(w.task)}</div>${ar(esc(w.hintsAr), 'small muted')}
    <textarea class="txt mt" rows="4" placeholder="Write here..." data-input="wcount" data-kw='${esc(JSON.stringify(w.keywords))}'></textarea><div class="tiny wc">0 words · Target words/structures used: 0/${w.keywords.length} (${esc(w.keywords.join(', '))})</div>
    <div class="mt">${btn('Show model answer', { act: 'toggle', variant: 'ghost', attrs: `data-target="#${id}" data-on="Hide model answer" data-off="Show model answer"` })}</div>
    <div id="${id}" hidden class="mt">${note(`Model answer: ${esc(w.model)}<br><span class="tiny">قارن كتابتك بالنموذج: الترتيب، علامات الترقيم، الحروف الكبيرة. ده نموذج مش الإجابة الوحيدة.</span>`, 'green')}</div>`); }).join('')}
    ${note('تصحيح الكتابة التلقائي بيحتاج خدمة AI (اختياري). من صفحة AI English Tutor تقدر تلصق كتابتك وتاخد تصحيح لو فعّلت الخدمة.')}</div>`;
}
handlers.wcount = (el) => {
  const kw = JSON.parse(el.dataset.kw); const t = el.value; const words = t.trim() ? t.trim().split(/\s+/).length : 0;
  const found = kw.filter((k) => t.toLowerCase().includes(k.toLowerCase())).length;
  el.nextElementSibling.textContent = `${words} words · Target words/structures used: ${found}/${kw.length} (${kw.join(', ')})`;
};
