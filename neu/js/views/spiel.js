import { esc, ic, toast, fmtDateLong, mins, vibrate } from '../ui.js';
import {
  FORMATS, GROUPS, formationById, formationsFor, playerById, byNumber, uid, periodName, periodShort,
  elapsedMs, clockText, lineupAtStart, onFieldNow, benchNow, planned, playingTime, score, sortedEvents,
  atFromMinute, generateLineup, suggestSub, slotGroup,
} from '../model.js';
import { pitch } from '../pitch.js';
import { reportHTML, reportText, printReport } from '../report.js';

export const minuteLabel = (m, e) => {
  const L = m.periodLen * 60;
  if (e.at > L) return `${(e.p + 1) * m.periodLen}+${Math.ceil((e.at - L) / 60)}′`;
  return `${e.p * m.periodLen + Math.max(1, Math.ceil(e.at / 60))}′`;
};
const nowMinute = m => m.clock.p * m.periodLen + Math.max(1, Math.ceil(elapsedMs(m) / 60000));
const pname = (S, id) => { if (id === 'og') return 'Eigentor Gegner'; const p = playerById(S, id); return p ? `${p.nr != null ? p.nr + ' ' : ''}${p.name}` : 'unbekannt'; };
const pchip = p => ({ nr: p.nr ?? '', name: p.name });
const TABS = [['aufstellung', 'Aufstellung', 'shirt'], ['live', 'Live', 'clock'], ['gegner', 'Gegner', 'eye'], ['bericht', 'Bericht', 'pdf']];
const OPP_TAGS = ['Hohes Pressing', 'Tiefer Block', 'Lange Bälle', 'Schnelles Umschalten', 'Über die Flügel', 'Standardstark', 'Kopfballstark', 'Starker Torwart', 'Viel Ballbesitz', 'Körperlich robust'];

export function render(ctx) {
  const { S, ui } = ctx;
  const m = ctx.match;
  if (!m) return '';
  const tab = ui.tab || 'aufstellung';
  const twin = m.teams.length > 1;
  const sc = m.teams.map(score);
  return `
  <header class="match-h">
    <button class="icon-btn" data-act="toList" aria-label="Zur Spielliste">${ic('back')}</button>
    <div class="grow"><h1>${m.venue === 'A' ? '@ ' : 'vs. '}${esc(m.opponent || 'Gegner offen')}</h1>
      <p class="sub">${fmtDateLong(m.date)}${m.time ? ', ' + esc(m.time) : ''} · ${FORMATS[m.fmt].label}${m.place ? ' · ' + esc(m.place) : ''}</p></div>
    ${m.clock.started ? `<div class="mini-score">${sc.map(s => `${s[0]}:${s[1]}`).join(' / ')}</div>` : ''}
    <button class="icon-btn" data-act="editMatch" aria-label="Spieldaten bearbeiten">${ic('edit')}</button>
  </header>
  <nav class="tabs" role="tablist">${TABS.map(([k, l, i]) => `<button role="tab" aria-selected="${tab === k}" data-act="tab" data-t="${k}">${ic(i)}<span>${l}</span>${k === 'live' && m.clock.run ? '<i class="live-dot"></i>' : ''}</button>`).join('')}</nav>
  ${twin && tab !== 'bericht' ? `<div class="seg team-seg" role="group" aria-label="Team">${m.teams.map((t, i) => `<button aria-pressed="${ui.team === i}" data-act="team" data-i="${i}">Team ${'AB'[i]}${m.clock.started ? ` <b>${sc[i][0]}:${sc[i][1]}</b>` : ''}</button>`).join('')}</div>` : ''}
  ${({ aufstellung: tAufstellung, live: tLive, gegner: tGegner, bericht: tBericht })[tab](ctx)}`;
}

/* ---------- Aufstellung ---------- */
function tAufstellung(ctx) {
  const { S, ui } = ctx; const m = ctx.match, t = ctx.team;
  const f = formationById(S, t.formation);
  const p = Math.min(ui.period || 0, m.periods - 1);
  const line = lineupAtStart(m, t, p);
  const isPlanned = p === 0 || planned(t, p);
  const others = m.teams.filter(x => x !== t).flatMap(x => x.squad);
  const players = [...S.players].filter(x => x.active !== false || t.squad.includes(x.id)).sort(byNumber);
  const squad = t.squad.map(id => playerById(S, id)).filter(Boolean).sort(byNumber);
  const bench = squad.filter(x => !line.includes(x.id));
  const filled = line.filter(Boolean).length;
  return `
  <section class="card">
    <div class="row between"><h2>${ic('users')}Kader für das Spiel</h2><span class="count">${squad.length} dabei</span></div>
    ${players.length ? `<div class="chips">${players.map(x => {
      const on = t.squad.includes(x.id), other = others.includes(x.id);
      return `<button class="pchip${on ? ' on' : ''}${other ? ' other' : ''}" data-act="toggleSquad" data-id="${x.id}" aria-pressed="${on}"><b>${esc(x.nr ?? '')}</b>${esc(x.name)}${other ? ` <small>Team ${'AB'[m.teams.findIndex(tt => tt.squad.includes(x.id))]}</small>` : ''}</button>`;
    }).join('')}</div>
    <div class="row gap"><button class="btn sm" data-act="squadAll">Alle</button><button class="btn sm" data-act="squadNone">Keinen</button></div>`
    : `<p class="mute">Noch keine Spieler im Kader. <a href="#/kader">Zum Kader</a></p>`}
  </section>
  <section class="card">
    <div class="row between wrap"><h2>${ic('board')}Startaufstellung</h2>
      <select data-bind="formation" aria-label="Formation">${formationsFor(S, f.size).map(x => `<option value="${x.id}"${x.id === t.formation ? ' selected' : ''}>${esc(x.name)}${x.preset ? '' : ' (eigene)'}</option>`).join('')}</select></div>
    ${m.periods > 1 ? `<div class="seg" role="group" aria-label="Abschnitt">${Array.from({ length: m.periods }, (_, i) => `<button aria-pressed="${p === i}" data-act="period" data-i="${i}">${periodName(m, i)}</button>`).join('')}</div>` : ''}
    ${!isPlanned ? `<p class="hint">${ic('bulb')}Ohne eigene Planung wird die Aufstellung vom Ende der ${periodName(m, p - 1)} übernommen (inklusive Wechsel). Tippe auf eine Position, um für die ${periodName(m, p)} neu zu planen.</p>` : ''}
    ${f.note ? `<p class="hint">${ic('note')}${esc(f.note)}</p>` : ''}
    <div class="pitch-wrap">${pitch(f.slots, line.map(id => id && playerById(S, id) ? pchip(playerById(S, id)) : null), { act: 'slotPick', selected: ui.sel })}</div>
    <div class="row gap wrap center">
      <button class="btn primary" data-act="gen" data-mode="fair" ${squad.length ? '' : 'disabled'}>${ic('wand')}Vorschlag: faire Spielzeit</button>
      <button class="btn" data-act="gen" data-mode="pos" ${squad.length ? '' : 'disabled'}>${ic('wand')}Nach Positionen</button>
      ${filled ? `<button class="btn ghost" data-act="clearLineup">${ic('x')}Leeren</button>` : ''}
    </div>
    <h3>Bank (${bench.length})</h3>
    ${bench.length ? `<div class="chips">${bench.map(x => `<span class="pchip static"><b>${esc(x.nr ?? '')}</b>${esc(x.name)}${x.pos ? ` <small class="g-${x.pos}">${x.pos}</small>` : ''}</span>`).join('')}</div>` : '<p class="mute">Niemand auf der Bank.</p>'}
  </section>
  <button class="btn primary big wide" data-act="tab" data-t="live">${ic('whistle')}Weiter zum Live-Modus</button>`;
}

/* ---------- Live ---------- */
function tLive(ctx) {
  const { S } = ctx; const m = ctx.match, t = ctx.team, c = m.clock;
  const f = formationById(S, t.formation);
  const on = onFieldNow(m, t);
  const pt = playingTime(m, t).total;
  const bench = benchNow(S, m, t);
  const [a, b] = score(t);
  const sug = c.started && !c.done ? suggestSub(S, m, t) : null;
  const evs = sortedEvents(t).reverse();
  const last = c.p === m.periods - 1;
  let ctrl;
  if (c.done) ctrl = `<p class="ended">${ic('check')}Spiel beendet</p><button class="btn ghost sm" data-act="reopen">Doch weiterspielen</button>`;
  else if (!c.started || (!c.run && c.base === 0)) ctrl = `<button class="btn kick big" data-act="kickoff">${ic('play')}Anpfiff${c.p > 0 ? ' ' + periodName(m, c.p) : ''}</button>`;
  else ctrl = `<button class="btn ${c.run ? '' : 'primary'} big" data-act="toggleClock">${ic(c.run ? 'pause' : 'play')}${c.run ? 'Pause' : 'Weiter'}</button>
     <button class="btn big" data-act="endPeriod">${ic(last ? 'stop' : 'next')}${last ? 'Abpfiff' : periodName(m, c.p) + ' beenden'}</button>`;
  return `
  <section class="scoreboard${c.run ? ' running' : ''}">
    <div class="sb-team"><span>${esc(S.team.name)}${m.teams.length > 1 ? ' ' + 'AB'[ctx.ui.team] : ''}</span></div>
    <div class="sb-score"><b>${a}</b><i>:</i><b>${b}</b></div>
    <div class="sb-team opp"><span>${esc(m.opponent || 'Gegner')}</span></div>
    <div class="sb-clock"><span class="period">${periodName(m, c.p)}</span><span class="clock" data-clock data-overtime>${clockText(elapsedMs(m))}</span>
      ${c.started && !c.done ? `<span class="adj"><button class="icon-btn sm" data-act="adj" data-d="-60" aria-label="Uhr eine Minute zurück">${ic('minus')}</button><button class="icon-btn sm" data-act="adj" data-d="60" aria-label="Uhr eine Minute vor">${ic('plus')}</button></span>` : ''}</div>
    <div class="sb-ctrl">${ctrl}</div>
  </section>
  <div class="quick">
    <button class="q goal" data-act="ev" data-k="goal">${ic('ball')}<span>Tor</span></button>
    <button class="q opp" data-act="ev" data-k="oppgoal">${ic('net')}<span>Gegentor</span></button>
    <button class="q sub" data-act="ev" data-k="sub">${ic('swap')}<span>Wechsel</span></button>
    <button class="q note" data-act="ev" data-k="note">${ic('note')}<span>Notiz</span></button>
  </div>
  ${sug ? `<section class="card suggest"><div>${ic('bulb')}<span><b>Wechselvorschlag für faire Spielzeit:</b> ${esc(pname(S, sug.in))} (${mins(pt[sug.in])}′) für ${esc(pname(S, sug.out))} (${mins(pt[sug.out])}′)</span></div>
    <button class="btn sm primary" data-act="ev" data-k="sub" data-in="${sug.in}" data-out="${sug.out}">Übernehmen</button></section>` : ''}
  <section class="card">
    <div class="pitch-wrap">${pitch(f.slots, on.map(id => { const p = id && playerById(S, id); return p ? { ...pchip(p), meta: c.started || c.done ? mins(pt[id]) + '′' : '' } : null; }), { act: 'livePick' })}</div>
    <h3>${ic('swap')}Bank</h3>
    ${bench.length ? `<div class="chips">${bench.map(x => `<button class="pchip" data-act="ev" data-k="sub" data-in="${x.id}"><b>${esc(x.nr ?? '')}</b>${esc(x.name)} <small>${mins(pt[x.id])}′</small></button>`).join('')}</div>` : '<p class="mute">Niemand auf der Bank.</p>'}
  </section>
  <section class="card">
    <h2>${ic('list')}Spielverlauf</h2>
    ${evs.length ? `<ol class="timeline">${evs.map(e => evRow(S, m, e, t)).join('')}</ol>` : '<p class="mute">Noch keine Ereignisse. Tore, Wechsel und Notizen erscheinen hier mit Minute.</p>'}
  </section>
  <section class="card">
    <h2>${ic('note')}Spielnotizen</h2>
    <textarea data-bind="teamNotes" rows="4" placeholder="Was lief gut, was nicht? Beobachtungen für die Halbzeitansprache …">${esc(t.notes)}</textarea>
  </section>
  <section class="card">
    <h2>${ic('clock')}Spielzeit</h2>${minutesTable(S, m, t)}
  </section>`;
}

function runningScore(t, e) {
  let a = 0, b = 0;
  for (const x of sortedEvents(t)) { if (x.type === 'goal') a++; if (x.type === 'oppgoal') b++; if (x.id === e.id) break; }
  return `${a}:${b}`;
}

function evRow(S, m, e, t) {
  let ico, body;
  if (e.type === 'goal') { ico = 'ball'; body = `<b>Tor ${esc(pname(S, e.scorer))}</b>${e.assist ? `<small>Vorlage ${esc(pname(S, e.assist))}</small>` : ''}`; }
  else if (e.type === 'oppgoal') { ico = 'net'; body = `<b>Gegentor</b>${e.text ? `<small>${esc(e.text)}</small>` : ''}`; }
  else if (e.type === 'sub') { ico = 'swap'; body = `<b><span class="in">▲ ${esc(pname(S, e.in))}</span> <span class="out">▼ ${esc(pname(S, e.out))}</span></b>`; }
  else { ico = 'note'; body = `<span>${esc(e.text || '')}</span>`; }
  const sc = e.type === 'goal' || e.type === 'oppgoal' ? `<span class="evscore">${runningScore(t, e)}</span>` : '';
  return `<li class="ev-${e.type}"><span class="evmin">${minuteLabel(m, e)}</span><span class="evico">${ic(ico)}</span><span class="evbody">${body}${m.periods > 1 ? `<small class="mute">${periodShort(m, e.p)}</small>` : ''}</span>${sc}
    <button class="icon-btn sm" data-act="editEv" data-id="${e.id}" aria-label="Ereignis bearbeiten">${ic('edit')}</button></li>`;
}

export function minutesTable(S, m, t) {
  const { total, per } = playingTime(m, t);
  const goals = {}, assists = {};
  for (const e of t.events) if (e.type === 'goal') { if (e.scorer) goals[e.scorer] = (goals[e.scorer] || 0) + 1; if (e.assist) assists[e.assist] = (assists[e.assist] || 0) + 1; }
  const ids = t.squad.filter(id => playerById(S, id)).sort((a, b) => (total[b] || 0) - (total[a] || 0) || byNumber(playerById(S, a), playerById(S, b)));
  if (!ids.length) return '<p class="mute">Kein Kader ausgewählt.</p>';
  const max = Math.max(1, ...ids.map(id => total[id] || 0));
  return `<table class="mtable"><thead><tr><th>Spieler</th>${m.periods > 1 ? per.map((_, i) => `<th class="num">${periodShort(m, i)}</th>`).join('') : ''}<th class="num">Gesamt</th><th class="num" title="Tore">${ic('ball', 'xs')}</th><th class="num" title="Vorlagen">${ic('assist', 'xs')}</th></tr></thead><tbody>
  ${ids.map(id => `<tr><td><span class="bar" style="--w:${Math.round((total[id] || 0) / max * 100)}%"></span>${esc(pname(S, id))}</td>${m.periods > 1 ? per.map(x => `<td class="num">${x[id] ? mins(x[id]) + '′' : '–'}</td>`).join('') : ''}<td class="num"><b>${mins(total[id])}′</b></td><td class="num">${goals[id] || ''}</td><td class="num">${assists[id] || ''}</td></tr>`).join('')}
  </tbody></table>`;
}

/* ---------- Gegner ---------- */
function tGegner(ctx) {
  const { S } = ctx; const m = ctx.match, t = ctx.team, o = t.opp;
  const own = formationById(S, t.formation), of = formationById(S, o.formation) || own;
  const line = m.clock.started ? onFieldNow(m, t) : lineupAtStart(m, t, 0);
  const labels = of.slots.map((s, i) => o.keyPlayers.find(k => k.slot === i)?.nr || '');
  return `
  <section class="card">
    <div class="row between wrap"><h2>${ic('shield')}Formation ${esc(m.opponent || 'Gegner')}</h2>
      <select data-bind="oppFormation" aria-label="Gegnerformation">${formationsFor(S, own.size).map(x => `<option value="${x.id}"${x.id === of.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
    <div class="pitch-wrap">${pitch(own.slots, line.map(id => { const p = id && playerById(S, id); return p ? pchip(p) : null; }), { opp: { slots: of.slots, labels } })}</div>
    <p class="mute center">Unten wir (${esc(own.name)}), oben ${esc(m.opponent || 'der Gegner')} (${esc(of.name)}).</p>
  </section>
  <section class="card">
    <h2>${ic('bulb')}Spielweise</h2>
    <div class="chips">${OPP_TAGS.map(x => `<button class="pchip tag${(o.tags || []).includes(x) ? ' on' : ''}" data-act="oppTag" data-v="${esc(x)}" aria-pressed="${(o.tags || []).includes(x)}">${esc(x)}</button>`).join('')}</div>
    <label>Besonderheiten und Plan gegen den Gegner<textarea data-bind="oppNotes" rows="4" placeholder="z. B. Nr. 10 sehr schnell, kurz decken. Torwart schwach bei hohen Bällen.">${esc(o.notes)}</textarea></label>
  </section>
  <section class="card">
    <h2>${ic('eye')}Auffällige Spieler</h2>
    ${o.keyPlayers.length ? `<ul class="klist">${o.keyPlayers.map((k, i) => `<li><span class="nr-badge opp">${esc(k.nr || '?')}</span><span class="grow">${esc(k.note)}</span><button class="icon-btn sm" data-act="delKey" data-i="${i}" aria-label="Entfernen">${ic('x')}</button></li>`).join('')}</ul>` : ''}
    <form data-form="addKey" class="row add"><input name="nr" class="w-nr" placeholder="Nr." inputmode="numeric" aria-label="Rückennummer"><input name="note" class="grow" placeholder="z. B. Linksfuß, gefährlich bei Standards" required aria-label="Notiz">
      <button class="btn" aria-label="Hinzufügen">${ic('plus')}</button></form>
  </section>`;
}

/* ---------- Bericht ---------- */
function tBericht(ctx) {
  return `<div class="row gap wrap report-acts">
      <button class="btn primary" data-act="pdf">${ic('pdf')}PDF / Drucken</button>
      ${navigator.share ? `<button class="btn" data-act="shareReport">${ic('share')}Teilen</button>` : ''}
      <button class="btn" data-act="copyReport">${ic('copy')}Text kopieren</button></div>
    <article class="card report-preview">${reportHTML(ctx.S, ctx.match)}</article>`;
}

/* ---------- Aktionen ---------- */
const nextFreeSlot = line => line.indexOf(null);
function materialize(m, t, p) { if (p > 0 && !planned(t, p)) t.starts[p] = lineupAtStart(m, t, p); if (!t.starts[p]) t.starts[p] = []; }
function addEvent(ctx, e) {
  const t = ctx.team; e.id = uid(); e.ts = Date.now(); t.events.push(e);
  if (e.type === 'goal') vibrate([60, 40, 60]); else vibrate(30);
  ctx.close(); ctx.commit();
  toast(e.type === 'goal' ? 'Tor eingetragen' : e.type === 'oppgoal' ? 'Gegentor eingetragen' : e.type === 'sub' ? 'Wechsel eingetragen' : 'Notiz gespeichert',
    { label: 'Rückgängig', run: () => { t.events = t.events.filter(x => x.id !== e.id); ctx.commit(); } });
}

export const actions = {
  toList: (el, ctx) => ctx.go('spiele'),
  editMatch: (el, ctx) => { ctx.ui.confirm = null; ctx.open({ kind: 'editMatch' }); },
  tab(el, ctx) { ctx.ui.tab = el.dataset.t; ctx.ui.sel = null; ctx.render(); scrollTo(0, 0); },
  team(el, ctx) { ctx.ui.team = +el.dataset.i; ctx.render(); },
  period(el, ctx) { ctx.ui.period = +el.dataset.i; ctx.render(); },
  toggleSquad(el, ctx) {
    const m = ctx.match, t = ctx.team, id = el.dataset.id;
    if (t.squad.includes(id)) {
      t.squad = t.squad.filter(x => x !== id);
      t.starts = t.starts.map(s => (s || []).map(x => x === id ? null : x));
    } else {
      for (const o of m.teams) if (o !== t && o.squad.includes(id)) { o.squad = o.squad.filter(x => x !== id); o.starts = o.starts.map(s => (s || []).map(x => x === id ? null : x)); }
      t.squad.push(id);
    }
    ctx.commit();
  },
  squadAll(el, ctx) { const m = ctx.match, t = ctx.team, other = new Set(m.teams.filter(x => x !== t).flatMap(x => x.squad)); t.squad = ctx.S.players.filter(p => p.active !== false && !other.has(p.id)).map(p => p.id); ctx.commit(); },
  squadNone(el, ctx) { const t = ctx.team; t.squad = []; t.starts = t.starts.map(s => (s || []).map(() => null)); ctx.commit(); },
  slotPick(el, ctx) { ctx.open({ kind: 'pickPlayer', i: +el.dataset.i, p: Math.min(ctx.ui.period || 0, ctx.match.periods - 1) }); },
  pickSet(el, ctx) {
    const m = ctx.match, t = ctx.team, { i, p } = ctx.ui.sheet;
    materialize(m, t, p);
    const line = t.starts[p]; const f = formationById(ctx.S, t.formation);
    while (line.length < f.slots.length) line.push(null);
    const id = el.dataset.id || null;
    const from = id ? line.indexOf(id) : -1;
    if (from >= 0) line[from] = line[i];      // tauschen, wenn schon auf dem Platz
    line[i] = id;
    ctx.close(); ctx.commit();
  },
  gen(el, ctx) {
    const m = ctx.match, t = ctx.team, p = Math.min(ctx.ui.period || 0, m.periods - 1);
    t.starts[p] = generateLineup(ctx.S, m, t, p, el.dataset.mode);
    ctx.commit(); toast(el.dataset.mode === 'fair' ? 'Wer bisher wenig gespielt hat, startet' : 'Nach Positionen aufgestellt');
  },
  clearLineup(el, ctx) { const m = ctx.match, t = ctx.team, p = Math.min(ctx.ui.period || 0, m.periods - 1); const old = t.starts[p]; t.starts[p] = p > 0 ? [] : old.map(() => null); ctx.commit(); toast('Aufstellung geleert', { label: 'Rückgängig', run: () => { t.starts[p] = old; ctx.commit(); } }); },

  kickoff(el, ctx) { const c = ctx.match.clock; Object.assign(c, { started: true, run: true, since: Date.now(), base: 0 }); vibrate(80); ctx.commit(); ctx.syncWakeLock(); },
  toggleClock(el, ctx) { const c = ctx.match.clock; if (c.run) { c.base += Date.now() - c.since; c.run = false; } else { c.since = Date.now(); c.run = true; } ctx.commit(); ctx.syncWakeLock(); },
  adj(el, ctx) { const c = ctx.match.clock; if (c.run) { c.base += Date.now() - c.since; c.since = Date.now(); } c.base = Math.max(0, c.base + (+el.dataset.d) * 1000); ctx.commit(); },
  endPeriod(el, ctx) {
    const m = ctx.match, c = m.clock;
    if (ctx.ui.confirm !== 'end') { ctx.ui.confirm = 'end'; el.innerHTML = ic('check') + 'Wirklich beenden?'; el.classList.add('pulse'); setTimeout(() => { if (ctx.ui.confirm === 'end') { ctx.ui.confirm = null; ctx.render(); } }, 4000); return; }
    ctx.ui.confirm = null;
    c.lens[c.p] = Math.floor(elapsedMs(m) / 1000);
    c.run = false;
    if (c.p < m.periods - 1) { c.p++; c.base = 0; ctx.ui.period = c.p; toast(`${periodName(m, c.p - 1)} beendet`); }
    else { c.done = true; c.base = c.lens[c.p] * 1000; toast('Abpfiff! Der Spielbericht ist fertig.'); }
    vibrate([100, 60, 100]); ctx.commit(); ctx.syncWakeLock();
  },
  reopen(el, ctx) { const c = ctx.match.clock; c.done = false; c.base = (c.lens[c.p] || 0) * 1000; c.run = false; ctx.commit(); },
  ev(el, ctx) { ctx.open({ kind: 'event', type: el.dataset.k, in: el.dataset.in, out: el.dataset.out }); },
  livePick(el, ctx) {
    const m = ctx.match, t = ctx.team, id = onFieldNow(m, t)[+el.dataset.i];
    if (!id) return ctx.open({ kind: 'event', type: 'sub' });
    ctx.open({ kind: 'onField', id });
  },
  editEv(el, ctx) { const e = ctx.team.events.find(x => x.id === el.dataset.id); if (e) ctx.open({ kind: 'event', type: e.type, edit: e.id }); },
  delEv(el, ctx) {
    const t = ctx.team, id = ctx.ui.sheet.edit, e = t.events.find(x => x.id === id), i = t.events.indexOf(e);
    t.events.splice(i, 1); ctx.close(); ctx.commit();
    toast('Ereignis gelöscht', { label: 'Rückgängig', run: () => { t.events.splice(i, 0, e); ctx.commit(); } });
  },
  oppTag(el, ctx) { const o = ctx.team.opp; o.tags = o.tags || []; const v = el.dataset.v; o.tags = o.tags.includes(v) ? o.tags.filter(x => x !== v) : [...o.tags, v]; ctx.commit(); },
  delKey(el, ctx) { ctx.team.opp.keyPlayers.splice(+el.dataset.i, 1); ctx.commit(); },
  pdf(el, ctx) { printReport(ctx.S, ctx.match); },
  async shareReport(el, ctx) { try { await navigator.share({ title: 'Spielbericht', text: reportText(ctx.S, ctx.match) }); } catch { } },
  async copyReport(el, ctx) { try { await navigator.clipboard.writeText(reportText(ctx.S, ctx.match)); toast('Bericht kopiert'); } catch { toast('Kopieren nicht möglich'); } },
};

let noteTimer;
const debounced = ctx => { clearTimeout(noteTimer); noteTimer = setTimeout(() => ctx.commit({ quiet: true }), 400); };
export const binds = {
  formation(el, ctx) {
    const t = ctx.team, f = formationById(ctx.S, el.value);
    t.formation = el.value;
    t.starts = t.starts.map(s => { const a = [...(s || [])].slice(0, f.slots.length); return a.length && a.some(Boolean) ? [...a, ...Array(f.slots.length - a.length).fill(null)] : s; });
    ctx.commit();
  },
  oppFormation(el, ctx) { ctx.team.opp.formation = el.value; ctx.commit(); },
  teamNotes(el, ctx) { ctx.team.notes = el.value; debounced(ctx); },
  oppNotes(el, ctx) { ctx.team.opp.notes = el.value; debounced(ctx); },
};

export const forms = {
  addKey(fd, ctx) { ctx.team.opp.keyPlayers.push({ nr: fd.get('nr').trim(), note: fd.get('note').trim() }); ctx.commit(); document.querySelector('form[data-form=addKey] [name=nr]')?.focus(); },
  event(fd, ctx) {
    const m = ctx.match, s = ctx.ui.sheet;
    const p = +(fd.get('p') ?? m.clock.p);
    const minute = +fd.get('min');
    // Unveränderte Minute im laufenden Abschnitt: sekundengenau übernehmen
    const live = !s.edit && p === m.clock.p && m.clock.started && !m.clock.done && minute === nowMinute(m);
    const at = live ? Math.floor(elapsedMs(m) / 1000) : atFromMinute(m, p, minute || 1);
    const e = { type: s.type, p, at };
    if (s.type === 'goal') { e.scorer = fd.get('scorer'); e.assist = fd.get('assist') || null; if (!e.scorer) return toast('Bitte Torschützen wählen'); if (e.assist && e.assist === e.scorer) return toast('Torschütze und Vorlage sind gleich'); }
    if (s.type === 'sub') { e.out = fd.get('out'); e.in = fd.get('in'); if (!e.out || !e.in) return toast('Bitte beide Spieler wählen'); if (e.out === e.in) return toast('Zweimal derselbe Spieler'); }
    if (s.type === 'oppgoal' || s.type === 'note') e.text = (fd.get('text') || '').trim();
    if (s.type === 'note' && !e.text) return toast('Bitte Text eingeben');
    if (s.edit) {
      const old = ctx.team.events.find(x => x.id === s.edit);
      const keepAt = old.p === p && minuteLabel(m, old).replace(/′$/, '') === String(minute);
      Object.assign(old, e, keepAt ? { at: old.at } : {});
      ctx.close(); ctx.commit(); return;
    }
    addEvent(ctx, e);
  },
};

const opt = (S, ids, sel, empty) => `${empty != null ? `<option value="">${empty}</option>` : ''}${ids.map(id => `<option value="${id}"${id === sel ? ' selected' : ''}>${esc(pname(S, id))}</option>`).join('')}`;

export const sheets = {
  pickPlayer(ctx, s) {
    const { S } = ctx; const m = ctx.match, t = ctx.team;
    const f = formationById(S, t.formation), slot = f.slots[s.i];
    const line = lineupAtStart(m, t, s.p);
    const cur = line[s.i];
    const g = slotGroup(slot.l);
    const squad = t.squad.map(id => playerById(S, id)).filter(Boolean).sort((a, b) => (a.pos === g ? 0 : 1) - (b.pos === g ? 0 : 1) || byNumber(a, b));
    return `<h2>${esc(slot.l)} · ${periodName(m, s.p)}</h2>
      <p class="mute">Spieler wählen. Wer schon aufgestellt ist, tauscht die Position.</p>
      <div class="picklist">${squad.map(p => { const at = line.indexOf(p.id); return `<button class="pick${p.id === cur ? ' cur' : ''}" data-act="pickSet" data-id="${p.id}"><span class="nr-badge">${esc(p.nr ?? '–')}</span><span class="grow">${esc(p.name)}</span>${p.pos ? `<span class="pos g-${p.pos}">${p.pos}</span>` : ''}${at >= 0 && at !== s.i ? `<small>${esc(f.slots[at].l)}</small>` : at < 0 ? '<small>Bank</small>' : ''}</button>`; }).join('') || '<p class="mute">Erst oben den Kader auswählen.</p>'}</div>
      <div class="sheet-acts">${cur ? `<button class="btn" data-act="pickSet" data-id="">Position frei lassen</button>` : ''}<span class="grow"></span><button class="btn" data-act="closeSheet">Schließen</button></div>`;
  },
  onField(ctx, s) {
    const p = playerById(ctx.S, s.id); if (!p) return null;
    return `<h2>${esc(pname(ctx.S, s.id))}</h2><div class="bigacts">
      <button class="q goal" data-act="ev" data-k="goal" data-in="${s.id}">${ic('ball')}<span>Tor erzielt</span></button>
      <button class="q sub" data-act="ev" data-k="sub" data-out="${s.id}">${ic('swap')}<span>Auswechseln</span></button></div>
      <div class="sheet-acts"><span class="grow"></span><button class="btn" data-act="closeSheet">Schließen</button></div>`;
  },
  event(ctx, s) {
    const { S } = ctx; const m = ctx.match, t = ctx.team;
    const e = s.edit ? t.events.find(x => x.id === s.edit) : null;
    const p = e ? e.p : m.clock.p;
    const minute = e ? (e.p * m.periodLen + Math.max(1, Math.ceil(e.at / 60))) : (m.clock.started || m.clock.done ? nowMinute(m) : 1);
    const on = (e ? lineupAtStart(m, t, p) : onFieldNow(m, t)).filter(Boolean);
    const onNow = onFieldNow(m, t).filter(Boolean);
    const bench = benchNow(S, m, t).map(x => x.id);
    const squad = t.squad.filter(id => playerById(S, id));
    const title = { goal: 'Tor', oppgoal: 'Gegentor', sub: 'Wechsel', note: 'Notiz' }[s.type];
    let fields = '';
    if (s.type === 'goal') {
      const sc = e?.scorer || s.in || '';
      const list = [...new Set([...onNow, ...on, ...(e ? squad : [])])];
      fields = `<label>Torschütze<select name="scorer" required>${opt(S, list, sc, '– wählen –')}<option value="og"${sc === 'og' ? ' selected' : ''}>Eigentor Gegner</option></select></label>
        <label>Vorlage<select name="assist">${opt(S, list, e?.assist || '', 'ohne Vorlage')}</select></label>`;
    } else if (s.type === 'sub') {
      const outs = e ? squad : onNow, ins = e ? squad : bench;
      fields = `<div class="grid2"><label><span class="out">▼ Raus</span><select name="out" required>${opt(S, outs, e?.out || s.out || '', '– wählen –')}</select></label>
        <label><span class="in">▲ Rein</span><select name="in" required>${opt(S, ins, e?.in || s.in || '', '– wählen –')}</select></label></div>
        ${!e && !ins.length ? '<p class="mute">Niemand auf der Bank. Kader unter „Aufstellung“ erweitern.</p>' : ''}`;
    } else {
      fields = `<label>${s.type === 'oppgoal' ? 'Notiz (optional)' : 'Notiz'}<textarea name="text" rows="3" ${s.type === 'note' ? 'required autofocus' : ''} placeholder="${s.type === 'oppgoal' ? 'z. B. Konter über links, Nr. 9' : 'Beobachtung, Verletzung, Karte …'}">${esc(e?.text || '')}</textarea></label>`;
    }
    return `<form data-form="event"><h2>${title}${e ? ' bearbeiten' : ''}</h2>${fields}
      <div class="grid2"><label>Minute<input type="number" name="min" min="1" max="200" value="${minute}" inputmode="numeric" required></label>
      ${m.periods > 1 ? `<label>Abschnitt<select name="p">${Array.from({ length: m.periods }, (_, i) => `<option value="${i}"${i === p ? ' selected' : ''}>${periodName(m, i)}</option>`).join('')}</select></label>` : '<input type="hidden" name="p" value="0">'}</div>
      <div class="sheet-acts">${e ? `<button type="button" class="btn danger" data-act="delEv">${ic('trash')}Löschen</button>` : ''}<span class="grow"></span><button type="button" class="btn" data-act="closeSheet">Abbrechen</button><button class="btn primary">${e ? 'Speichern' : 'Eintragen'}</button></div></form>`;
  },
};
