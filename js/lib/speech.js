export const ttsSupported = 'speechSynthesis' in window;
export function speak(text, rate = 0.85) {
  if (!ttsSupported) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate;
  const v = window.speechSynthesis.getVoices().find((x) => x.lang.startsWith('en')); if (v) u.voice = v;
  window.speechSynthesis.speak(u); return true;
}
export function speakLines(lines, rate = 0.85, done) {
  if (!ttsSupported) return false; window.speechSynthesis.cancel();
  lines.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = rate; if (i === lines.length - 1 && done) u.onend = done; window.speechSynthesis.speak(u); });
  return true;
}
export const stopSpeaking = () => ttsSupported && window.speechSynthesis.cancel();
// Speech-to-text (built into Chrome/Edge/Safari). It is NOT a pronunciation scorer.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const sttSupported = Boolean(SR);
export function listen(onResult, onEnd) {
  if (!SR) { onEnd('unsupported'); return () => {}; }
  const r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
  r.onresult = (e) => onResult(e.results[0][0].transcript);
  r.onerror = (e) => onEnd(e.error); r.onend = () => onEnd();
  r.start(); return () => r.stop();
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);
/** Word overlap between target and what the browser heard. TEXT matching only, not pronunciation scoring. */
export function compareText(target, heard) {
  const t = norm(target), hs = new Set(norm(heard));
  const words = t.map((w) => ({ w, ok: hs.has(w) }));
  return { words, percent: t.length ? Math.round((words.filter((x) => x.ok).length / t.length) * 100) : 0 };
}
