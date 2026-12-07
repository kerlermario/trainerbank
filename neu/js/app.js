// Einstieg: Zustand, Router, Ereignis-Verteilung, Uhr, Service Worker.
import * as store from './store.js';
import { $, $$, toast } from './ui.js';
import { elapsedMs, clockText } from './model.js';
import * as kader from './views/kader.js';
import * as spiele from './views/spiele.js';
import * as spiel from './views/spiel.js';
import * as taktik from './views/taktik.js';
import * as statistik from './views/statistik.js';
import * as mehr from './views/mehr.js';

const VIEWS = { spiel, spiele, kader, taktik, statistik, mehr };
const ACTIONS = { closeSheet: (el, ctx) => ctx.close() }, BINDS = {}, FORMS = {}, SHEETS = {};
for (const v of Object.values(VIEWS)) {
  Object.assign(ACTIONS, v.actions); Object.assign(BINDS, v.binds); Object.assign(FORMS, v.forms); Object.assign(SHEETS, v.sheets);
}

export const ctx = {
  S: store.emptyState(),
  ui: { view: 'spiele', tab: 'aufstellung', team: 0, period: 0, sheet: null, confirm: null },
  /** Änderung speichern und neu zeichnen. */
  commit(opts = {}) { store.save(ctx.S, setSaveState); if (!opts.quiet) render(); },
  render: () => render(),
  go(view, extra = {}) { Object.assign(ctx.ui, { view, sheet: null, confirm: null }, extra); location.hash = '#/' + view; render(); scrollTo(0, 0); },
  open(sheet) { ctx.ui.sheet = sheet; renderSheet(); },
  close() { ctx.ui.sheet = null; renderSheet(); },
  get match() { return ctx.S.matches.find(m => m.id === ctx.S.current); },
  get team() { const m = ctx.match; return m && m.teams[Math.min(ctx.ui.team, m.teams.length - 1)]; },
};
window.__tb = ctx; // für Tests und Fehlersuche

function setSaveState(ok) {
  const el = $('#savestate');
  if (!el) return;
  el.dataset.s = ok;
  el.title = ok === 'fail' ? 'Speichern fehlgeschlagen! Bitte Sicherung herunterladen.' : 'Auf diesem Gerät gespeichert';
}

/* ---------- Zeichnen ---------- */
function render() {
  const v = VIEWS[ctx.ui.view] || VIEWS.spiele;
  const main = $('#main');
  const focus = document.activeElement?.dataset?.bind ? { b: document.activeElement.dataset.bind, k: document.activeElement.dataset.k, s: document.activeElement.selectionStart } : null;
  main.innerHTML = v.render(ctx);
  $$('#nav a').forEach(a => a.setAttribute('aria-current', a.dataset.v === ctx.ui.view || (ctx.ui.view === 'spiel' && a.dataset.v === 'spiele' && !ctx.match) ? 'page' : 'false'));
  $('#nav a[data-v="spiel"]').hidden = !ctx.match;
  if (focus) { const el = main.querySelector(`[data-bind="${focus.b}"]${focus.k ? `[data-k="${focus.k}"]` : ''}`); if (el) { el.focus(); try { el.setSelectionRange(focus.s, focus.s); } catch { } } }
  v.mounted?.(ctx, main);
  renderSheet();
  tick();
}

function renderSheet() {
  const d = $('#sheet');
  const s = ctx.ui.sheet;
  if (!s) { if (d.open) d.close(); return; }
  const html = SHEETS[s.kind]?.(ctx, s);
  if (html == null) { ctx.ui.sheet = null; if (d.open) d.close(); return; }
  d.innerHTML = `<div class="sheet-in">${html}</div>`;
  if (!d.open) d.showModal();
  d.querySelector('[autofocus]')?.focus();
}
$('#sheet').addEventListener('close', () => { ctx.ui.sheet = null; });
$('#sheet').addEventListener('click', e => { if (e.target === e.currentTarget) ctx.close(); });

/* ---------- Ereignisse ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  fn(el, ctx, e);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-act][role=button]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
// Felder mit data-on="change" melden sich erst beim Verlassen, alle anderen bei jeder Eingabe.
const onBind = e => {
  const el = e.target.closest('[data-bind]');
  if (!el || !BINDS[el.dataset.bind]) return;
  const wantsChange = el.dataset.on === 'change' || el.type === 'file';
  if ((e.type === 'change') !== wantsChange) return;
  BINDS[el.dataset.bind](el, ctx, e);
};
document.addEventListener('input', onBind);
document.addEventListener('change', onBind);
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  FORMS[f.dataset.form]?.(new FormData(f), ctx, f);
});

function route() {
  const v = location.hash.replace(/^#\/?/, '') || (ctx.match ? 'spiel' : 'spiele');
  ctx.ui.view = VIEWS[v] ? v : 'spiele';
  if (ctx.ui.view === 'spiel' && !ctx.match) ctx.ui.view = 'spiele';
  ctx.ui.sheet = null;
  render();
}
addEventListener('hashchange', route);

/* ---------- Uhr ---------- */
let lastFull = 0;
function tick() {
  const m = ctx.match;
  if (!m) return;
  const ms = elapsedMs(m);
  $$('[data-clock]').forEach(el => (el.textContent = clockText(ms)));
  $$('[data-overtime]').forEach(el => el.classList.toggle('over', ms > m.periodLen * 60000));
}
setInterval(() => {
  tick();
  const m = ctx.match;
  // Spielzeiten auf dem Platz jede halbe Minute auffrischen, wenn gerade nichts bearbeitet wird
  if (m?.clock.run && ctx.ui.view === 'spiel' && !ctx.ui.sheet && Date.now() - lastFull > 30000 && !document.activeElement?.matches('input,textarea,select')) { lastFull = Date.now(); render(); }
}, 1000);

/* ---------- Bildschirm an lassen, solange die Uhr läuft ---------- */
let lock = null;
export async function syncWakeLock() {
  const want = !!ctx.match?.clock.run && document.visibilityState === 'visible';
  try {
    if (want && !lock && 'wakeLock' in navigator) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => (lock = null)); }
    if (!want && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}
document.addEventListener('visibilitychange', syncWakeLock);
ctx.syncWakeLock = syncWakeLock;

/* ---------- Installation ---------- */
let deferred = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; ctx.canInstall = true; $('#install').hidden = false; });
addEventListener('appinstalled', () => { deferred = null; ctx.canInstall = false; $('#install').hidden = true; toast('Trainerbank wurde installiert'); });
ctx.install = async () => {
  if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; $('#install').hidden = true; }
  else ctx.open({ kind: 'installhelp' });
};
$('#install').onclick = () => ctx.install();
ctx.standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/* ---------- Service Worker mit Update-Hinweis ---------- */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const offer = w => toast('Neue Version verfügbar', { label: 'Aktualisieren', run: () => w.postMessage('skip') });
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
  }).catch(() => { });
  // Nur nach einem bestätigten Update neu laden, nicht bei der allerersten Installation
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; store.flush(); location.reload(); } });
}

/* ---------- Start ---------- */
(async () => {
  try { const s = await store.load(); if (s) ctx.S = s; } catch (e) { console.error(e); }
  if (!ctx.S.upd && store.readOldApp()) ctx.ui.offerImport = true;
  route();
  store.persist();
  syncWakeLock();
})();
