// Spielbericht: HTML für Vorschau und PDF (Druckansicht), Text zum Teilen.
import { esc, fmtDateLong, mins } from './ui.js';
import { FORMATS, formationById, playerById, score, sortedEvents, playingTime, periodName, periodShort, resultOf } from './model.js';

const minuteLabel = (m, e) => { const L = m.periodLen * 60; return e.at > L ? `${(e.p + 1) * m.periodLen}+${Math.ceil((e.at - L) / 60)}′` : `${e.p * m.periodLen + Math.max(1, Math.ceil(e.at / 60))}′`; };
const pname = (S, id) => { if (id === 'og') return 'Eigentor Gegner'; const p = playerById(S, id); return p ? `${p.nr != null ? p.nr + ' ' : ''}${p.name}` : 'unbekannt'; };
const RES = { S: 'Sieg', U: 'Unentschieden', N: 'Niederlage' };

function teamBlock(S, m, t, i) {
  const twin = m.teams.length > 1;
  const [a, b] = score(t);
  const f = formationById(S, t.formation), of = formationById(S, t.opp.formation);
  const { total, per } = playingTime(m, t);
  const goals = {}, assists = {};
  for (const e of t.events) if (e.type === 'goal') { goals[e.scorer] = (goals[e.scorer] || 0) + 1; if (e.assist) assists[e.assist] = (assists[e.assist] || 0) + 1; }
  const ids = t.squad.filter(id => playerById(S, id)).sort((x, y) => (total[y] || 0) - (total[x] || 0) || (playerById(S, x).nr ?? 999) - (playerById(S, y).nr ?? 999));
  const evs = sortedEvents(t);
  let lastP = -1; const rows = [];
  let sa = 0, sb = 0;
  for (const e of evs) {
    if (m.periods > 1 && e.p !== lastP) { lastP = e.p; rows.push(`<tr class="per"><td colspan="3">${periodName(m, e.p)}</td></tr>`); }
    let txt;
    if (e.type === 'goal') { sa++; txt = `<b>Tor ${sa}:${sb}</b> ${esc(pname(S, e.scorer))}${e.assist ? ` <span class="mute">(Vorlage ${esc(pname(S, e.assist))})</span>` : ''}`; }
    else if (e.type === 'oppgoal') { sb++; txt = `<b>Gegentor ${sa}:${sb}</b>${e.text ? ` <span class="mute">${esc(e.text)}</span>` : ''}`; }
    else if (e.type === 'sub') txt = `Wechsel: <span class="in">▲ ${esc(pname(S, e.in))}</span> für <span class="out">▼ ${esc(pname(S, e.out))}</span>`;
    else txt = `<i>${esc(e.text)}</i>`;
    rows.push(`<tr class="r-${e.type}"><td class="num">${minuteLabel(m, e)}</td><td class="ico"></td><td>${txt}</td></tr>`);
  }
  return `<section class="rp-team">
    ${twin ? `<h2>Team ${'AB'[i]}</h2>` : ''}
    <div class="rp-score"><span>${esc(S.team.name)}</span><b>${a} : ${b}</b><span>${esc(m.opponent || 'Gegner')}</span></div>
    ${m.clock.done ? `<p class="rp-res r-${resultOf([a, b])}">${RES[resultOf([a, b])]}</p>` : ''}
    <div class="rp-grid">
      <div><h3>Spielverlauf</h3>${rows.length ? `<table class="rp-ev">${rows.join('')}</table>` : '<p class="mute">Keine Ereignisse erfasst.</p>'}</div>
      <div><h3>Spielzeit</h3>${ids.length ? `<table class="rp-min"><thead><tr><th>Spieler</th>${m.periods > 1 ? per.map((_, k) => `<th class="num">${periodShort(m, k)}</th>`).join('') : ''}<th class="num">Min.</th><th class="num">T</th><th class="num">V</th></tr></thead><tbody>
        ${ids.map(id => `<tr${total[id] ? '' : ' class="mute"'}><td>${esc(pname(S, id))}</td>${m.periods > 1 ? per.map(x => `<td class="num">${x[id] ? mins(x[id]) : '–'}</td>`).join('') : ''}<td class="num"><b>${mins(total[id]) || '–'}</b></td><td class="num">${goals[id] || ''}</td><td class="num">${assists[id] || ''}</td></tr>`).join('')}</tbody></table>` : '<p class="mute">Kein Kader.</p>'}</div>
    </div>
    <div class="rp-grid">
      <div><h3>Unsere Taktik</h3><p>Grundformation: <b>${esc(f?.name || '')}</b></p>${f?.note ? `<p>${esc(f.note)}</p>` : ''}${t.notes ? `<h3>Spielnotizen</h3><p class="pre">${esc(t.notes)}</p>` : ''}</div>
      <div><h3>Gegner</h3><p>Formation: <b>${esc(of?.name || '')}</b></p>
        ${(t.opp.tags || []).length ? `<p>${t.opp.tags.map(esc).join(' · ')}</p>` : ''}
        ${t.opp.notes ? `<p class="pre">${esc(t.opp.notes)}</p>` : ''}
        ${t.opp.keyPlayers.length ? `<ul>${t.opp.keyPlayers.map(k => `<li><b>${esc(k.nr ? 'Nr. ' + k.nr : '')}</b> ${esc(k.note)}</li>`).join('')}</ul>` : ''}</div>
    </div></section>`;
}

export function reportHTML(S, m) {
  return `<div class="rp">
    <header class="rp-h"><div><p class="rp-kicker">Spielbericht</p><h1>${esc(S.team.name)} ${m.venue === 'A' ? 'bei' : 'gegen'} ${esc(m.opponent || 'Gegner')}</h1>
      <p>${fmtDateLong(m.date)}${m.time ? ', ' + esc(m.time) + ' Uhr' : ''}${m.place ? ' · ' + esc(m.place) : ''} · ${FORMATS[m.fmt].label} · ${m.periods > 1 ? `${m.periods} × ${m.periodLen} Min.` : `${m.periodLen} Min.`}</p></div></header>
    ${m.teams.map((t, i) => teamBlock(S, m, t, i)).join('')}
    <footer class="rp-f">Erstellt mit Trainerbank · ${new Date().toLocaleDateString('de-DE')}</footer></div>`;
}

export function reportText(S, m) {
  const L = [`Spielbericht ${S.team.name} ${m.venue === 'A' ? 'bei' : 'gegen'} ${m.opponent || 'Gegner'}`, `${fmtDateLong(m.date)} · ${FORMATS[m.fmt].label}`];
  m.teams.forEach((t, i) => {
    const [a, b] = score(t);
    L.push('', `${m.teams.length > 1 ? `Team ${'AB'[i]}: ` : ''}Ergebnis ${a}:${b}`);
    let sa = 0, sb = 0;
    for (const e of sortedEvents(t)) {
      const mm = minuteLabel(m, e).replace('′', "'");
      if (e.type === 'goal') { sa++; L.push(`${mm} ${sa}:${sb} ${pname(S, e.scorer)}${e.assist ? ` (Vorlage ${pname(S, e.assist)})` : ''}`); }
      else if (e.type === 'oppgoal') { sb++; L.push(`${mm} ${sa}:${sb} Gegentor${e.text ? ` (${e.text})` : ''}`); }
      else if (e.type === 'sub') L.push(`${mm} Wechsel: ${pname(S, e.in)} für ${pname(S, e.out)}`);
      else L.push(`${mm} ${e.text}`);
    }
    const { total } = playingTime(m, t);
    const ids = Object.keys(total).filter(id => total[id] > 0).sort((x, y) => total[y] - total[x]);
    if (ids.length) L.push('', 'Spielzeit: ' + ids.map(id => `${pname(S, id)} ${mins(total[id])}'`).join(', '));
    if (t.notes) L.push('', 'Notizen: ' + t.notes);
    if (t.opp.notes) L.push('Gegner: ' + t.opp.notes);
  });
  return L.join('\n');
}

export function printReport(S, m) {
  const el = document.getElementById('print');
  el.innerHTML = reportHTML(S, m);
  const old = document.title;
  document.title = `Spielbericht ${m.date || ''} ${m.opponent || ''}`.trim();
  const done = () => { document.title = old; el.innerHTML = ''; removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  setTimeout(() => print(), 50);
}
