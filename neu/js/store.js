// Speicherung: IndexedDB (robuster und größer als localStorage), localStorage als Notlösung.
// Dazu Übernahme der Daten aus der bisherigen Trainerbank (gleiche Domain, Schlüssel "trainerbank-v1").
import { PRESETS, uid } from './model.js';

export const SCHEMA = 2;
const DB = 'trainerbank-neu', STORE = 'kv', KEY = 'state', LS = 'trainerbank-neu';
export const OLD_LS = 'trainerbank-v1';

export const emptyState = () => ({ schema: SCHEMA, team: { name: 'Mein Team' }, players: [], formations: [], matches: [], current: null, upd: 0 });

function idb() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in self)) return rej(new Error('no idb'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
let dbp = null;
const db = () => (dbp ||= idb());

async function idbGet() {
  const d = await db();
  return new Promise((res, rej) => { const r = d.transaction(STORE).objectStore(STORE).get(KEY); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function idbSet(v) {
  const d = await db();
  return new Promise((res, rej) => { const t = d.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(v, KEY); t.oncomplete = res; t.onerror = () => rej(t.error); });
}

export async function load() {
  let s = null;
  try { s = await idbGet(); } catch { /* Fallback unten */ }
  if (!s) { try { const t = localStorage.getItem(LS); if (t) s = JSON.parse(t); } catch { } }
  return s ? normalize(s) : null;
}

let timer = null, pending = null;
export function save(S, onDone) {
  S.upd = Date.now();
  pending = S;
  clearTimeout(timer);
  timer = setTimeout(flush, 250, onDone);
}
export async function flush(onDone) {
  if (!pending) return;
  const S = pending; pending = null;
  const json = JSON.stringify(S);
  let ok = 'idb';
  try { await idbSet(JSON.parse(json)); } catch { ok = 'ls'; }
  try { localStorage.setItem(LS, json); } catch { if (ok === 'ls') ok = 'fail'; }
  onDone?.(ok);
}
addEventListener('pagehide', () => flush());
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

/** Browser bitten, die Daten nicht automatisch zu löschen (wichtig auf iOS/Android). */
export async function persist() {
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) return await navigator.storage.persist(); return true; } catch { return false; }
}

/* ---------- Format-Pflege und Übernahme ---------- */
export function normalize(s) {
  if (!s || typeof s !== 'object') throw new Error('Keine gültige Sicherung');
  if (s.schema === SCHEMA) return { ...emptyState(), ...s };
  if (Array.isArray(s.players) && Array.isArray(s.matches)) return fromV1(s);
  throw new Error('Unbekanntes Datenformat');
}

/** Umwandlung aus dem Format der bisherigen Trainerbank. */
export function fromV1(o) {
  const S = emptyState();
  S.players = (o.players || []).map(p => ({ id: p.id || uid(), nr: p.nr === '' || p.nr == null ? null : +p.nr, name: String(p.name || '').trim(), pos: p.pos || '', active: true }));
  S.formations = (o.forms || []).filter(f => !PRESETS.some(p => p.id === f.id)).map(f => ({ id: f.id, name: f.name, size: f.size, note: f.note || '', slots: (f.pos || []).map(x => ({ l: x.l, x: x.x, y: x.y })) }));
  const isPast = d => d && d < new Date().toISOString().slice(0, 10);
  S.matches = (o.matches || []).map(m => {
    const per = m.per || 1, plen = m.plen || ({ '11': 45, '7': 25, '5': 20, twin: 25 }[m.fmt] || 45);
    const anyEv = (m.games || []).some(g => (g.ev || []).length);
    const ended = isPast(m.date) || (anyEv && !m.clock?.run);
    return {
      id: m.id || uid(), fmt: m.fmt || '11', opponent: m.opp || '', date: m.date || '', time: '', place: m.place || '', venue: /ausw/i.test(m.place || '') ? 'A' : 'H',
      periods: per, periodLen: plen, created: Date.now(),
      clock: ended ? { p: per - 1, run: false, base: 0, since: 0, started: true, done: true, lens: [] }
                   : { p: 0, run: false, base: m.clock?.base || 0, since: 0, started: !!(m.clock?.base), done: false, lens: [] },
      teams: (m.games || []).map(g => ({
        formation: g.form, squad: g.squad || [], notes: g.notes || '',
        starts: g.starts || [g.start || []],
        opp: { formation: g.opp?.form || g.form, notes: g.opp?.notes || '', keyPlayers: [], show: g.opp?.show !== false },
        events: (g.ev || []).map(e => {
          const p = e.p || 0, at = Math.max(0, ((e.min || 0) - p * plen) * 60);
          const base = { id: e.id || uid(), p, at, ts: e.ts || 0 };
          if (e.t === 'goal') return { ...base, type: 'goal', scorer: e.sc, assist: e.as || null };
          if (e.t === 'sub') return { ...base, type: 'sub', out: e.out, in: e.in };
          return { ...base, type: e.t === 'opp' ? 'oppgoal' : 'note', text: e.note || '' };
        }),
      })),
    };
  });
  // Halbzeit-Aufstellungen auf die Anzahl Abschnitte bringen
  for (const m of S.matches) for (const t of m.teams) { while (t.starts.length < m.periods) t.starts.push([]); t.starts.length = m.periods; }
  return S;
}

export function readOldApp() {
  try { const t = localStorage.getItem(OLD_LS); if (!t) return null; const o = JSON.parse(t); return (o.players?.length || o.matches?.length) ? o : null; } catch { return null; }
}
