import { esc, ic, fmtDateLong, toast } from '../ui.js';
import { FORMATS, newMatch, score, resultOf, today, newTeam } from '../model.js';

const RES = { S: 'Sieg', U: 'Remis', N: 'Niederlage' };
const status = m => m.clock.done ? 'done' : m.clock.started ? 'live' : 'plan';

export function render(ctx) {
  const { S } = ctx;
  const list = [...S.matches].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.created - a.created);
  const rec = { S: 0, U: 0, N: 0 }; let gf = 0, ga = 0;
  for (const m of S.matches) if (m.clock.done) for (const t of m.teams) { const s = score(t); rec[resultOf(s)]++; gf += s[0]; ga += s[1]; }
  const played = rec.S + rec.U + rec.N;
  return `
  <header class="page-h"><h1>Spiele</h1><p class="sub">${esc(S.team.name)}</p></header>
  ${ctx.ui.offerImport ? `<section class="card note-card"><h2>${ic('upload')}Daten aus der bisherigen Trainerbank</h2>
     <p>Auf diesem Gerät liegen Spieler und Spiele aus der bisherigen Version. Sollen sie übernommen werden? Die alte Version bleibt unverändert.</p>
     <div class="row gap"><button class="btn primary" data-act="importOld">Übernehmen</button><button class="btn" data-act="dismissOld">Nicht jetzt</button></div></section>` : ''}
  <button class="btn primary big wide" data-act="newMatch">${ic('plus')}Neues Spiel</button>
  ${played ? `<section class="card season"><div class="rec"><b class="r-S">${rec.S}</b><span>Siege</span></div><div class="rec"><b class="r-U">${rec.U}</b><span>Remis</span></div><div class="rec"><b class="r-N">${rec.N}</b><span>Niederl.</span></div><div class="rec"><b>${gf}:${ga}</b><span>Tore</span></div></section>` : ''}
  ${list.length ? `<ul class="mlist">${list.map(m => {
    const st = status(m);
    const res = m.teams.map(t => { const s = score(t); return `<span class="score r-${st === 'done' ? resultOf(s) : 'x'}">${s[0]}:${s[1]}</span>`; }).join('');
    return `<li><button class="mrow${m.id === S.current ? ' cur' : ''}" data-act="openMatch" data-id="${m.id}">
      <span class="mmain"><b>${m.venue === 'A' ? '@ ' : ''}${esc(m.opponent || 'Gegner offen')}</b><small>${fmtDateLong(m.date)}${m.time ? ', ' + esc(m.time) : ''} · ${FORMATS[m.fmt].label}</small></span>
      <span class="mres">${st === 'plan' ? '<span class="chip-s plan">geplant</span>' : st === 'live' ? '<span class="chip-s live">läuft</span>' : ''}${st !== 'plan' ? res : ''}</span></button></li>`;
  }).join('')}</ul>` : `<section class="empty">${ic('ball', 'xl')}<p>Noch keine Spiele. Lege das erste Spiel an, dann geht es weiter mit Kader, Aufstellung und Live-Erfassung.</p></section>`}`;
}

export const actions = {
  newMatch: (el, ctx) => ctx.open({ kind: 'newMatch' }),
  openMatch(el, ctx) { ctx.S.current = el.dataset.id; const m = ctx.match; ctx.commit({ quiet: true }); ctx.go('spiel', { tab: m.clock.started && !m.clock.done ? 'live' : m.clock.done ? 'bericht' : 'aufstellung', team: 0, period: 0 }); },
  async importOld(el, ctx) {
    const { readOldApp, fromV1 } = await import('../store.js');
    const o = readOldApp(); if (!o) return;
    const n = fromV1(o);
    ctx.S = { ...n, team: ctx.S.team };
    ctx.ui.offerImport = false;
    ctx.commit();
    toast(`${n.players.length} Spieler und ${n.matches.length} Spiele übernommen`);
  },
  dismissOld(el, ctx) { ctx.ui.offerImport = false; ctx.S.upd = ctx.S.upd || 1; ctx.commit(); },
  delMatch(el, ctx) {
    if (ctx.ui.confirm !== 'del') { ctx.ui.confirm = 'del'; el.textContent = 'Wirklich löschen?'; el.classList.add('pulse'); return; }
    const id = ctx.S.current; const old = ctx.S.matches.find(m => m.id === id); const idx = ctx.S.matches.indexOf(old);
    ctx.S.matches = ctx.S.matches.filter(m => m.id !== id); ctx.S.current = null; ctx.ui.confirm = null;
    ctx.commit({ quiet: true }); ctx.go('spiele');
    toast('Spiel gelöscht', { label: 'Rückgängig', run: () => { ctx.S.matches.splice(idx, 0, old); ctx.S.current = id; ctx.commit(); } });
  },
};

export const binds = {
  nmFmt(el) { const f = FORMATS[el.value]; const form = el.form; form.periods.value = f.periods; form.periodLen.value = f.periodLen; },
};

export const forms = {
  newMatch(fd, ctx) {
    const m = newMatch(ctx.S, { fmt: fd.get('fmt'), opponent: fd.get('opponent').trim(), date: fd.get('date'), time: fd.get('time'), venue: fd.get('venue'), periods: +fd.get('periods') || 2, periodLen: +fd.get('periodLen') || 45 });
    m.place = fd.get('place').trim();
    // Kader des letzten Spiels mit gleichem Format als Vorschlag übernehmen
    const last = [...ctx.S.matches].filter(x => x.fmt === m.fmt).sort((a, b) => b.created - a.created)[0];
    if (last) m.teams.forEach((t, i) => { if (last.teams[i]) { t.squad = [...last.teams[i].squad].filter(id => ctx.S.players.some(p => p.id === id && p.active !== false)); t.formation = last.teams[i].formation; } });
    else { const act = ctx.S.players.filter(p => p.active !== false).map(p => p.id); if (m.teams.length === 1) m.teams[0].squad = act; }
    ctx.S.matches.push(m); ctx.S.current = m.id;
    ctx.close(); ctx.commit({ quiet: true });
    ctx.go('spiel', { tab: 'aufstellung', team: 0, period: 0 });
  },
  editMatch(fd, ctx) {
    const m = ctx.match;
    m.opponent = fd.get('opponent').trim(); m.date = fd.get('date'); m.time = fd.get('time'); m.venue = fd.get('venue'); m.place = fd.get('place').trim();
    const per = Math.max(1, Math.min(4, +fd.get('periods') || m.periods)); m.periodLen = +fd.get('periodLen') || m.periodLen;
    if (per !== m.periods) { m.periods = per; for (const t of m.teams) { while (t.starts.length < per) t.starts.push([]); t.starts.length = per; } if (m.clock.p >= per) m.clock.p = per - 1; }
    ctx.close(); ctx.commit();
  },
};

const matchFields = (m, isNew) => `
  <label>Gegner<input name="opponent" value="${esc(m?.opponent || '')}" placeholder="z. B. SV Musterstadt" ${isNew ? 'autofocus' : ''}></label>
  <div class="grid2"><label>Datum<input type="date" name="date" value="${esc(m?.date || today())}"></label><label>Anstoß<input type="time" name="time" value="${esc(m?.time || '')}"></label></div>
  <div class="grid2"><label>Heim/Auswärts<select name="venue"><option value="H"${m?.venue !== 'A' ? ' selected' : ''}>Heimspiel</option><option value="A"${m?.venue === 'A' ? ' selected' : ''}>Auswärtsspiel</option></select></label>
  <label>Ort/Platz<input name="place" value="${esc(m?.place || '')}" placeholder="optional"></label></div>`;

export const sheets = {
  newMatch() {
    return `<form data-form="newMatch"><h2>Neues Spiel</h2>${matchFields(null, true)}
      <label>Spielform<select name="fmt" data-bind="nmFmt">${Object.entries(FORMATS).map(([k, f]) => `<option value="${k}">${f.label}</option>`).join('')}</select></label>
      <div class="grid2"><label>Abschnitte<select name="periods">${[1, 2, 3, 4].map(n => `<option value="${n}"${n === 2 ? ' selected' : ''}>${n === 1 ? '1 (durchgehend)' : n === 2 ? '2 Halbzeiten' : n + ' Abschnitte'}</option>`).join('')}</select></label>
      <label>Minuten je Abschnitt<input type="number" name="periodLen" min="1" max="90" value="45" inputmode="numeric"></label></div>
      <div class="sheet-acts"><span class="grow"></span><button type="button" class="btn" data-act="closeSheet">Abbrechen</button><button class="btn primary">Anlegen</button></div></form>`;
  },
  editMatch(ctx) {
    const m = ctx.match;
    return `<form data-form="editMatch"><h2>Spieldaten</h2>${matchFields(m)}
      <div class="grid2"><label>Abschnitte<select name="periods">${[1, 2, 3, 4].map(n => `<option value="${n}"${n === m.periods ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Minuten je Abschnitt<input type="number" name="periodLen" min="1" max="90" value="${m.periodLen}" inputmode="numeric"></label></div>
      <p class="mute">Spielform: ${FORMATS[m.fmt].label}</p>
      <div class="sheet-acts"><button type="button" class="btn danger" data-act="delMatch">${ic('trash')}Spiel löschen</button><span class="grow"></span><button type="button" class="btn" data-act="closeSheet">Abbrechen</button><button class="btn primary">Speichern</button></div></form>`;
  },
};
