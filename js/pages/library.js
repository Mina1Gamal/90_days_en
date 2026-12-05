import { esc, stripAlt, today } from '../lib/util.js';
import { app, actions } from '../lib/store.js';
import { CATEGORIES, DAYS, DICTIONARY, LESSONS, PHRASES } from '../data/index.js';
import { card, ar, badge, btn, linkBtn, note, empty, H, say, select, handlers } from '../ui/ui.js';
import { grammarBlock } from '../ui/sections.js';

export function grammarAcademy(root) {
  const items = Object.values(LESSONS).filter((l) => l.grammar).sort((a, b) => a.day - b.day);
  if (!items.length) { root.innerHTML = empty('No grammar lessons installed yet'); return; }
  root.innerHTML = `<div class="stack">${H('Grammar Academy', 'كل قواعد الدروس في مكان واحد، بالترتيب')}<div class="split"><div class="card side-list"><ul class="plain">${items.map((l) => `<li><button class="listbtn" data-g="${l.day}">Day ${l.day}: ${esc(l.grammar.titleAr)}</button></li>`).join('')}</ul></div><div id="gbody"></div></div></div>`;
  const open = (d) => { document.querySelectorAll('[data-g]').forEach((b) => b.classList.toggle('on', +b.dataset.g === d)); document.getElementById('gbody').innerHTML = `<div class="stack">${grammarBlock(LESSONS[d].grammar)}${linkBtn(`#/lesson/${d}?tab=grammar`, 'Open in lesson Day ' + d)}</div>`; };
  root.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => open(+b.dataset.g))); open(items[0].day);
}

export function vocabulary(root, params, q, preset) {
  const cats = preset || CATEGORIES;
  root.innerHTML = `<div class="stack">${!preset ? H('Professional English Dictionary', `${DICTIONARY.length} terms in this build`) : ''}<div class="row gap wrap"><input class="txt grow" id="vq" placeholder="Search English or Arabic…">
    ${select('vc', [['all', 'All categories'], ...cats.map((c) => [c, c])], 'all')}${select('vl', [['all', 'All levels'], ...['A1', 'A1+', 'A2', 'A2+', 'B1-'].map((l) => [l, l])], 'all')}
    <button class="btn btn-primary vv" data-v="all">All</button><button class="btn btn-ghost vv" data-v="fav">Favorites</button><button class="btn btn-ghost vv" data-v="review">Needs review</button></div><div id="vlist"></div></div>`;
  let view = 'all';
  const $ = (id) => root.querySelector('#' + id);
  const draw = () => {
    const s = app.s; const qq = $('vq').value.toLowerCase(); const cat = $('vc').value; const lv = $('vl').value;
    const list = DICTIONARY.filter((d) => (!preset || preset.includes(d.cat)) && (cat === 'all' || d.cat === cat) && (lv === 'all' || d.level === lv) && `${d.en} ${d.ar}`.toLowerCase().includes(qq)
      && (view === 'all' || (view === 'fav' ? s.vocab[d.id]?.fav : s.vocab[d.id]?.saved && s.vocab[d.id].due <= today())));
    $('vlist').innerHTML = !list.length ? empty('Nothing here', view === 'fav' ? 'ضيف كلمات للمفضلة بالنجمة' : view === 'review' ? 'مفيش كلمات مستحقة للمراجعة النهارده' : 'جرّب فلتر تاني')
      : `<div class="grid2">${list.slice(0, 200).map((d) => { const st = s.vocab[d.id]; return card(`<div class="between"><div><div class="big-w">${esc(d.en)} ${say(stripAlt(d.en))}</div><div class="tiny">/${esc(d.pron)}/ · ${esc(d.cat)} · ${d.level}${d.day ? ' · Day ' + d.day : ''}</div></div>
        <button class="star ${st?.fav ? 'on' : ''}" data-act="vfav" data-id="${esc(d.id)}" aria-label="Favorite">★</button></div>${ar(esc(d.ar))}${d.defEn ? `<div class="small">${esc(d.defEn)}</div>` : ''}<div class="small it">“${esc(d.example)}” ${say(d.example)}</div>${d.syn ? `<div class="tiny">Related: ${esc(d.syn)}</div>` : ''}
        <div class="mt">${btn(st?.saved ? 'In My Vocabulary ✓' : 'Add to My Vocabulary', { act: 'vsave2', variant: st?.saved ? 'gold' : 'ghost', attrs: `data-id="${esc(d.id)}"` })}</div>`, 'tight'); }).join('')}</div>${list.length > 200 ? '<p class="small muted">Showing first 200. Use search/filters.</p>' : ''}`;
  };
  ['vq', 'vc', 'vl'].forEach((id) => $(id).addEventListener('input', draw));
  root.querySelectorAll('.vv').forEach((b) => b.addEventListener('click', () => { view = b.dataset.v; root.querySelectorAll('.vv').forEach((x) => { x.className = `btn ${x === b ? 'btn-primary' : 'btn-ghost'} vv`; }); draw(); }));
  root._redraw = draw; draw();
}
handlers.vfav = (el) => { actions.vocabAct(el.dataset.id, { fav: !app.s.vocab[el.dataset.id]?.fav }); el.classList.toggle('on'); };
handlers.vsave2 = (el) => { const id = el.dataset.id; const on = !app.s.vocab[id]?.saved; actions.vocabAct(id, { saved: on }); el.textContent = on ? 'In My Vocabulary ✓' : 'Add to My Vocabulary'; el.className = `btn btn-${on ? 'gold' : 'ghost'}`; };

export function phrasebook(root, params, q, cats) {
  const all = Array.from(new Set(PHRASES.filter((p) => !cats || cats.includes(p.cat)).map((p) => p.cat)));
  root.innerHTML = `<div class="stack">${!cats ? H('Business English Phrasebook', `${PHRASES.length} phrases in this build`) : ''}<div class="row gap wrap"><input class="txt grow" id="pq" placeholder="Search phrases…">${select('pc', [['all', 'All sections'], ...all.map((c) => [c, c])], 'all')}</div><div id="plist"></div></div>`;
  const draw = () => {
    const qq = root.querySelector('#pq').value.toLowerCase(); const cat = root.querySelector('#pc').value;
    const list = PHRASES.filter((p) => (!cats || cats.includes(p.cat)) && (cat === 'all' || p.cat === cat) && `${p.en} ${p.ar}`.toLowerCase().includes(qq));
    root.querySelector('#plist').innerHTML = !list.length ? empty('No phrases') : `<div class="grid2">${list.map((p) => card(`<div class="between"><div class="b">${esc(p.en)}</div>${say(p.en)}</div><div class="tiny">/${esc(p.pron)}/</div>${ar(esc(p.ar))}${ar('متى تستخدمها؟ ' + esc(p.when), 'small muted')}<div class="small it">“${esc(p.example)}”</div><div class="row gap mt">${badge(esc(p.cat), 'navy')}${badge(p.formality, p.formality === 'Formal' ? 'gold' : 'gray')}</div>`)).join('')}</div>`;
  };
  ['pq', 'pc'].forEach((id) => root.querySelector('#' + id).addEventListener('input', draw)); draw();
}

function topicHub(root, { title, sub, days, cats, phraseCats }) {
  root.innerHTML = `<div class="stack-l">${H(title, sub)}${card(`<h2>Related lessons</h2><ul class="grid2 plain">${days.map((d) => `<li><a class="lnk" href="#/lesson/${d}">Day ${d}: ${esc(DAYS[d - 1].titleEn)}</a>${!LESSONS[d] ? '<span class="tiny orange"> (content coming)</span>' : ''}</li>`).join('')}</ul>`)}
    <h2>Vocabulary</h2><div id="hv"></div><h2>Useful phrases</h2><div id="hp"></div></div>`;
  vocabulary(root.querySelector('#hv'), {}, {}, cats); phrasebook(root.querySelector('#hp'), {}, {}, phraseCats);
}
export const hospitality = (root) => topicHub(root, { title: 'Hospitality English', sub: 'مفردات وجمل الفنادق: استقبال، هاوس كيبينج، مطاعم، أمن', days: [16, 31, 32, 33, 34, 35, 36], cats: ['Hospitality & Hotel Operations', 'Front Office', 'Housekeeping', 'Food & Beverage', 'Security & Engineering', 'Customer Service & Guest Relations'], phraseCats: ['Front Desk', 'Hospitality', 'Phone'] });
export const learningDev = (root) => topicHub(root, { title: 'Learning & Development English', sub: 'إنجليزي التدريب: TNA, OJT, تقييم التدريب, LMS', days: [37, 38, 39, 40, 41, 42], cats: ['Learning & Development', 'Training & Coaching', 'Human Resources', 'Performance Management'], phraseCats: ['Training & Development'] });
