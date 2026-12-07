// Fachlogik: Formate, Formationen, Spielzeit, Statistik, Aufstellungsgenerator.
// Keine DOM-Zugriffe, damit alles einzeln testbar bleibt.

export const FORMATS = {
  '11':   { size: 11, teams: 1, label: '11 gegen 11', periods: 2, periodLen: 45 },
  '7':    { size: 7,  teams: 1, label: '7 gegen 7',   periods: 2, periodLen: 25 },
  '5':    { size: 5,  teams: 1, label: '5 gegen 5',   periods: 2, periodLen: 20 },
  'twin': { size: 7,  teams: 2, label: 'Twin Games (2× 7 gegen 7)', periods: 2, periodLen: 25 },
};

export const GROUPS = { TW: 'Torwart', ABW: 'Abwehr', MF: 'Mittelfeld', ANG: 'Angriff' };
const SLOT_GROUP = { TW:'TW', LV:'ABW', RV:'ABW', IV:'ABW', LIB:'ABW', AV:'ABW', DM:'MF', ZM:'MF', LM:'MF', RM:'MF', OM:'MF', LA:'ANG', RA:'ANG', ST:'ANG', MS:'ANG' };
const POS_ALIASES = { TW:'TW', TORWART:'TW', GK:'TW', TOR:'TW', ABW:'ABW', ABWEHR:'ABW', VERTEIDIGER:'ABW', VERTEIDIGUNG:'ABW', DEF:'ABW', MF:'MF', MITTELFELD:'MF', MID:'MF', ANG:'ANG', ANGRIFF:'ANG', STURM:'ANG', 'STÜRMER':'ANG', STUERMER:'ANG', FW:'ANG' };

/** Positionsgruppe einer Slot-Bezeichnung (z. B. "IV" → "ABW"). */
export const slotGroup = label => SLOT_GROUP[String(label || '').toUpperCase()] || '';
/** Freitext-Position (CSV, Eingabe) auf eine Gruppe abbilden. */
export const normPos = txt => {
  const t = String(txt || '').trim().toUpperCase();
  return POS_ALIASES[t] || SLOT_GROUP[t] || '';
};

const F = (id, name, size, s) => ({
  id, name, size, preset: true, note: '',
  slots: s.split(' ').map(t => { const [l, x, y] = t.split(':'); return { l, x: +x, y: +y }; }),
});
// IDs bewusst identisch zur bisherigen App, damit übernommene Spiele ihre Formation behalten.
export const PRESETS = [
  F('p11-442', '4-4-2', 11, 'TW:50:4 LV:12:26 IV:37:20 IV:63:20 RV:88:26 LM:12:56 ZM:37:50 ZM:63:50 RM:88:56 ST:37:88 ST:63:88'),
  F('p11-433', '4-3-3', 11, 'TW:50:4 LV:12:26 IV:37:20 IV:63:20 RV:88:26 ZM:28:54 DM:50:44 ZM:72:54 LA:14:84 ST:50:92 RA:86:84'),
  F('p11-4231', '4-2-3-1', 11, 'TW:50:4 LV:12:26 IV:37:20 IV:63:20 RV:88:26 DM:36:42 DM:64:42 LM:14:68 OM:50:68 RM:86:68 ST:50:92'),
  F('p11-41212', '4-1-2-1-2 (Raute)', 11, 'TW:50:4 LV:12:26 IV:37:20 IV:63:20 RV:88:26 DM:50:40 LM:24:56 RM:76:56 OM:50:70 ST:37:90 ST:63:90'),
  F('p11-352', '3-5-2', 11, 'TW:50:4 IV:24:20 IV:50:17 IV:76:20 LM:8:58 ZM:32:50 DM:50:40 ZM:68:50 RM:92:58 ST:37:88 ST:63:88'),
  F('p11-343', '3-4-3', 11, 'TW:50:4 IV:24:20 IV:50:17 IV:76:20 LM:10:52 ZM:37:48 ZM:63:48 RM:90:52 LA:16:84 ST:50:90 RA:84:84'),
  F('p11-532', '5-3-2', 11, 'TW:50:4 LV:8:32 IV:28:20 IV:50:17 IV:72:20 RV:92:32 ZM:28:54 DM:50:46 ZM:72:54 ST:37:88 ST:63:88'),
  F('p7-231', '2-3-1', 7, 'TW:50:4 IV:30:24 IV:70:24 LM:12:56 ZM:50:50 RM:88:56 ST:50:88'),
  F('p7-321', '3-2-1', 7, 'TW:50:4 LV:16:28 IV:50:22 RV:84:28 ZM:32:56 ZM:68:56 ST:50:88'),
  F('p7-312', '3-1-2', 7, 'TW:50:4 LV:16:28 IV:50:22 RV:84:28 ZM:50:52 ST:30:86 ST:70:86'),
  F('p7-2121', '2-1-2-1', 7, 'TW:50:4 IV:30:24 IV:70:24 DM:50:44 LM:18:66 RM:82:66 ST:50:90'),
  F('p7-222', '2-2-2', 7, 'TW:50:4 IV:30:24 IV:70:24 ZM:30:54 ZM:70:54 ST:30:86 ST:70:86'),
  F('p5-22', '2-2', 5, 'TW:50:4 IV:30:28 IV:70:28 ST:30:74 ST:70:74'),
  F('p5-121', '1-2-1 (Raute)', 5, 'TW:50:4 IV:50:24 LM:16:54 RM:84:54 ST:50:86'),
  F('p5-211', '2-1-1', 5, 'TW:50:4 IV:30:24 IV:70:24 ZM:50:54 ST:50:86'),
];

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export const allFormations = S => [...PRESETS, ...S.formations];
export const formationById = (S, id) => allFormations(S).find(f => f.id === id);
export const formationsFor = (S, size) => allFormations(S).filter(f => f.size === size);
export const playerById = (S, id) => S.players.find(p => p.id === id);
export const byNumber = (a, b) => (a.nr ?? 999) - (b.nr ?? 999) || a.name.localeCompare(b.name, 'de');

const PERIOD_WORD = { 1: 'Spielzeit', 2: 'Halbzeit', 3: 'Drittel', 4: 'Viertel' };
export const periodName = (m, p) => m.periods === 1 ? 'Spiel' : `${p + 1}. ${PERIOD_WORD[m.periods] || 'Abschnitt'}`;
export const periodShort = (m, p) => m.periods === 1 ? '' : `${p + 1}.${m.periods === 2 ? ' HZ' : ''}`;

export function newTeam(S, size, periods) {
  const f = formationsFor(S, size)[0];
  return { formation: f.id, starts: Array.from({ length: periods }, () => Array(size).fill(null)), squad: [], events: [], notes: '',
           opp: { formation: f.id, notes: '', keyPlayers: [], show: true } };
}

export function newMatch(S, { fmt = '11', opponent = '', date = today(), time = '', venue = 'H', periods, periodLen } = {}) {
  const F = FORMATS[fmt];
  const per = periods || F.periods;
  return {
    id: uid(), fmt, opponent, date, time, venue, periods: per, periodLen: periodLen || F.periodLen,
    clock: { p: 0, run: false, base: 0, since: 0, started: false, done: false, lens: [] },
    teams: Array.from({ length: F.teams }, () => newTeam(S, F.size, per)), created: Date.now(),
  };
}

/* ---------- Uhr ---------- */
export const elapsedMs = m => m.clock.base + (m.clock.run ? Date.now() - m.clock.since : 0);
export const clockText = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
/** Länge einer Halbzeit in Sekunden: tatsächlich gespielt (inkl. Nachspielzeit), sonst Sollwert. */
export const periodSecs = (m, p) => {
  const c = m.clock;
  if (p < c.p || c.done) return c.lens[p] || m.periodLen * 60;
  if (p === c.p) return Math.floor(elapsedMs(m) / 1000);
  return 0;
};
export const eventMinute = (m, e) => e.p * m.periodLen + Math.max(1, Math.ceil(e.at / 60));
export const atFromMinute = (m, p, minute) => Math.max(0, (minute - p * m.periodLen) * 60);
export const sortedEvents = team => [...team.events].sort((a, b) => a.p - b.p || a.at - b.at || a.ts - b.ts);

/* ---------- Aufstellung je Halbzeit ---------- */
const isEmpty = arr => !arr || arr.every(x => !x);
/** Aufstellung zu Beginn von Halbzeit p: geplant oder vom Ende der vorherigen übernommen. */
export function lineupAtStart(m, team, p) {
  if (p === 0 || !isEmpty(team.starts[p])) return [...(team.starts[p] || [])];
  return lineupAtEnd(m, team, p - 1);
}
export function lineupAtEnd(m, team, p, untilSec = Infinity) {
  const line = lineupAtStart(m, team, p);
  for (const e of sortedEvents(team)) {
    if (e.type !== 'sub' || e.p !== p || e.at > untilSec) continue;
    const i = line.indexOf(e.out);
    if (i >= 0) line[i] = e.in; else { const j = line.indexOf(null); if (j >= 0) line[j] = e.in; }
  }
  return line;
}
/** Wer steht jetzt (laut Uhr) auf dem Platz. */
export const onFieldNow = (m, team) => lineupAtEnd(m, team, m.clock.p);
export const benchNow = (S, m, team) => {
  const on = new Set(onFieldNow(m, team));
  return team.squad.filter(id => !on.has(id)).map(id => playerById(S, id)).filter(Boolean).sort(byNumber);
};
export const planned = (team, p) => !isEmpty(team.starts[p]);

/** Spielzeit in Sekunden je Spieler, gesamt und je Halbzeit. */
export function playingTime(m, team) {
  const total = {}, per = [];
  const last = m.clock.done ? m.periods - 1 : m.clock.p;
  const playedAny = m.clock.started || m.clock.done || team.events.length;
  for (let p = 0; p < m.periods; p++) {
    const map = {}; per.push(map);
    if (!playedAny || p > last) continue;
    const end = periodSecs(m, p);
    if (end <= 0) continue;
    const on = {};
    lineupAtStart(m, team, p).forEach(id => { if (id) on[id] = 0; });
    for (const e of sortedEvents(team)) {
      if (e.type !== 'sub' || e.p !== p) continue;
      const t = Math.min(e.at, end);
      if (e.out in on) { map[e.out] = (map[e.out] || 0) + t - on[e.out]; delete on[e.out]; }
      on[e.in] = t;
    }
    for (const id in on) map[id] = (map[id] || 0) + end - on[id];
    for (const id in map) total[id] = (total[id] || 0) + map[id];
  }
  return { total, per };
}

export function score(team) {
  let own = 0, opp = 0;
  for (const e of team.events) { if (e.type === 'goal') own++; else if (e.type === 'oppgoal') opp++; }
  return [own, opp];
}
export const resultOf = ([a, b]) => a > b ? 'S' : a < b ? 'N' : 'U';

/* ---------- Saisonstatistik ---------- */
export function seasonStats(S) {
  const st = {};
  const row = id => st[id] || (st[id] = { id, games: 0, starts: 0, secs: 0, goals: 0, assists: 0 });
  for (const m of S.matches) {
    for (const t of m.teams) {
      const pt = playingTime(m, t).total;
      const first = lineupAtStart(m, t, 0);
      for (const id in pt) if (pt[id] > 0) { row(id).games++; row(id).secs += pt[id]; }
      first.forEach(id => { if (id && pt[id] > 0) row(id).starts++; });
      for (const e of t.events) {
        if (e.type === 'goal' && e.scorer && e.scorer !== 'og') row(e.scorer).goals++;
        if (e.type === 'goal' && e.assist) row(e.assist).assists++;
      }
    }
  }
  return st;
}

/* ---------- Aufstellungsgenerator ---------- */
/**
 * Verteilt den Kader auf die Positionen einer Formation.
 * mode 'fair': Wer bisher (Saison + frühere Halbzeiten dieses Spiels) wenig gespielt hat, startet.
 * mode 'pos':  Positionstreue zuerst, Spielzeit nur als Gleichstand-Entscheider.
 */
export function generateLineup(S, m, team, p, mode = 'fair') {
  const f = formationById(S, team.formation);
  const season = seasonStats({ ...S, matches: S.matches.filter(x => x.id !== m.id) });
  // In früheren Halbzeiten dieses Spiels geplante Einsätze zählen mit (Rotation über die Halbzeiten).
  const plannedSecs = {};
  for (let q = 0; q < p; q++) lineupAtStart(m, team, q).forEach(id => { if (id) plannedSecs[id] = (plannedSecs[id] || 0) + m.periodLen * 60; });
  const pool = team.squad.map(id => playerById(S, id)).filter(Boolean);
  // Geplante Einsätze in diesem Spiel wiegen schwerer als die Saison-Minuten.
  const load = pl => (plannedSecs[pl.id] || 0) * 50 + (season[pl.id]?.secs || 0);
  const lineup = Array(f.slots.length).fill(null);
  const used = new Set();
  const fit = (pl, slot) => {
    const g = slotGroup(slot.l), pg = pl.pos || '';
    if (g === 'TW') return pg === 'TW' ? 0 : pg ? 3 : 2;
    if (pg === 'TW') return 4;               // Torhüter nur im Notfall ins Feld
    return pg === g ? 0 : pg ? 1 : 1;
  };
  // Torwart zuerst, dann die übrigen Positionen
  const order = f.slots.map((s, i) => i).sort((a, b) => (slotGroup(f.slots[b].l) === 'TW') - (slotGroup(f.slots[a].l) === 'TW'));
  let candidates = pool;
  if (mode === 'fair') {
    // Wer spielt überhaupt? Die mit der geringsten Belastung, Torwart separat.
    const keepers = pool.filter(x => x.pos === 'TW').sort((a, b) => load(a) - load(b));
    const field = pool.filter(x => x.pos !== 'TW').sort((a, b) => load(a) - load(b));
    const nKeep = f.slots.some(s => slotGroup(s.l) === 'TW') ? 1 : 0;
    candidates = [...keepers.slice(0, nKeep), ...field.slice(0, f.slots.length - Math.min(nKeep, keepers.length))];
    if (candidates.length < f.slots.length) candidates = [...candidates, ...keepers.slice(nKeep)];
  }
  for (const i of order) {
    const slot = f.slots[i];
    const best = candidates.filter(x => !used.has(x.id))
      .sort((a, b) => fit(a, slot) - fit(b, slot) || load(a) - load(b) || byNumber(a, b))[0];
    if (best) { lineup[i] = best.id; used.add(best.id); }
  }
  return lineup;
}

/** Wechselvorschlag für faire Spielzeit: längster Feldspieler raus, kürzester Bankspieler rein. */
export function suggestSub(S, m, team) {
  const f = formationById(S, team.formation);
  const pt = playingTime(m, team).total;
  const on = onFieldNow(m, team);
  const bench = benchNow(S, m, team).filter(p => p.pos !== 'TW');
  if (!bench.length) return null;
  const inP = [...bench].sort((a, b) => (pt[a.id] || 0) - (pt[b.id] || 0))[0];
  const outs = on.map((id, i) => ({ id, i, l: f?.slots[i]?.l })).filter(x => x.id && slotGroup(x.l) !== 'TW');
  if (!outs.length) return null;
  const grp = inP.pos;
  outs.sort((a, b) => ((slotGroup(a.l) === grp) ? 0 : 1) - ((slotGroup(b.l) === grp) ? 0 : 1) || (pt[b.id] || 0) - (pt[a.id] || 0));
  // Positionstreue nur, wenn der Unterschied in der Spielzeit nicht groß ist
  const longest = [...outs].sort((a, b) => (pt[b.id] || 0) - (pt[a.id] || 0))[0];
  const out = (pt[longest.id] || 0) - (pt[outs[0].id] || 0) > 300 ? longest : outs[0];
  return { out: out.id, in: inP.id };
}
