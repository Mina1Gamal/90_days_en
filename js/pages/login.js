import { esc } from '../lib/util.js';
import { loginEmail, loginGoogle, registerEmail } from '../lib/firebase.js';
import { handlers, note } from '../ui/ui.js';
export default function login(root) {
  root.innerHTML = `<div class="login-wrap"><div class="card login"><div class="center"><div class="brand big"><span class="gold">EN90</span> Academy</div><p class="small muted">90-Day English for Hospitality &amp; Business</p></div>
    <button class="btn btn-ghost wide" data-act="lg">Continue with Google</button><div class="center tiny muted">or email &amp; password</div>
    <input class="txt" id="le" type="email" autocomplete="email" placeholder="Email"><input class="txt" id="lp" type="password" autocomplete="current-password" placeholder="Password (6+ characters)"><div id="lerr"></div>
    <div class="row gap"><button class="btn btn-primary grow" data-act="li">Log in</button><button class="btn btn-gold grow" data-act="lr">Create account</button></div>
    <p dir="rtl" class="ar center tiny muted">الموقع مخصص لمتعلم واحد. بياناتك محفوظة في حسابك أنت بس (قواعد Firestore بتمنع أي حد تاني).</p></div></div>`;
}
const run = async (f) => { const e = document.getElementById('lerr'); e.innerHTML = ''; try { await f(); } catch (x) { e.innerHTML = note(esc(String(x.message).replace('Firebase: ', '')), 'orange'); } };
const creds = () => [document.getElementById('le').value.trim(), document.getElementById('lp').value];
handlers.lg = () => run(loginGoogle);
handlers.li = () => run(() => { const [e, p] = creds(); if (!e || p.length < 6) throw new Error('اكتب الإيميل وكلمة سر 6 حروف على الأقل'); return loginEmail(e, p); });
handlers.lr = () => run(() => { const [e, p] = creds(); if (!e || p.length < 6) throw new Error('اكتب الإيميل وكلمة سر 6 حروف على الأقل'); return registerEmail(e, p); });
