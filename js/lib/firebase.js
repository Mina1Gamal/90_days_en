import { firebaseConfig as cfg, VAPID_KEY } from '../firebase-config.js';
export const firebaseConfigured = Boolean(cfg.apiKey && cfg.projectId && cfg.appId && cfg.authDomain);
export const vapidKey = VAPID_KEY;
const V = '10.12.2'; const CDN = `https://www.gstatic.com/firebasejs/${V}`;
let fb = null;
async function init() {
  if (!firebaseConfigured) return null; if (fb) return fb;
  const [M, A, F] = await Promise.all([import(`${CDN}/firebase-app.js`), import(`${CDN}/firebase-auth.js`), import(`${CDN}/firebase-firestore.js`)]);
  const app = M.initializeApp(cfg); fb = { app, A, F, auth: A.getAuth(app), db: F.getFirestore(app) }; return fb;
}
export async function watchAuth(cb) {
  const f = await init(); if (!f) { cb(null); return () => {}; }
  return f.A.onAuthStateChanged(f.auth, cb);
}
export const loginGoogle = async () => { const f = await init(); return f.A.signInWithPopup(f.auth, new f.A.GoogleAuthProvider()); };
export const loginEmail = async (e, p) => { const f = await init(); return f.A.signInWithEmailAndPassword(f.auth, e, p); };
export const registerEmail = async (e, p) => { const f = await init(); return f.A.createUserWithEmailAndPassword(f.auth, e, p); };
export const logout = async () => { const f = await init(); if (f) await f.A.signOut(f.auth); };
export async function cloudGet(col, id) { const f = await init(); if (!f) return null; const s = await f.F.getDoc(f.F.doc(f.db, col, id)); return s.exists() ? s.data() : null; }
export async function cloudSet(col, id, data) { const f = await init(); if (!f) return; await f.F.setDoc(f.F.doc(f.db, col, id), { ...data, updatedAt: Date.now() }); }
export async function registerPush() {
  const f = await init(); if (!f || !VAPID_KEY) return null;
  const Msg = await import(`${CDN}/firebase-messaging.js`); if (!(await Msg.isSupported())) return null;
  const q = new URLSearchParams({ apiKey: cfg.apiKey, projectId: cfg.projectId, messagingSenderId: cfg.messagingSenderId || '', appId: cfg.appId });
  const reg = await navigator.serviceWorker.register('./firebase-messaging-sw.js?' + q.toString());
  return Msg.getToken(Msg.getMessaging(f.app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
}
