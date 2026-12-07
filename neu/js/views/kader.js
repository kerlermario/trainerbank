import { esc, ic, toast, download, mins } from '../ui.js';
import { GROUPS, byNumber, uid, seasonStats, playerById } from '../model.js';
import { parseCSV, toCSV } from '../csv.js';

const posBadge = p => p ? `<span class="pos g-${p}">${p}</span>` : '<span class="pos">–</span>';
const posSelect = (val, name = 'pos') => `<select name="${name}">${['', ...Object.keys(GROUPS)].map(k => `<option value="${k}"${k === (val || '') ? ' selected' : ''}>${k ? GROUPS[k] : 'Position offen'}</option>`).join('')}</select>`;

export function render({ S, ui }) {
  const st = seasonStats(S);
  const list = [...S.players].sort(byNumber);
  const counts = Object.keys(GROUPS).map(k => `${GROUPS[k]} ${list.filter(p => p.pos === k).length}`).join(' · ');
  const q = (ui.q || '').toLowerCase();
  const shown = q ? list.filter(p => p.name.toLowerCase().includes(q) || String(p.nr ?? '').startsWith(q)) : list;
  return `
  <header class="page-h"><h1>Kader</h1><p class="sub">${list.length} Spieler${list.length ? ' · ' + counts : ''}</p></header>
  <section class="card">
    <form data-form="addPlayer" class="row add">
      <input name="nr" inputmode="numeric" pattern="[0-9]*" maxlength="3" placeholder="Nr." aria-label="Rückennummer" class="w-nr">
      <input name="name" placeholder="Name" aria-label="Name" required autocomplete="off" class="grow">
      ${posSelect('')}
      <button class="btn primary" aria-label="Spieler hinzufügen">${ic('plus')}<span>Hinzufügen</span></button>
    </form>
    <div class="row gap tools">
      <button class="btn" data-act="openImport">${ic('upload')}CSV importieren</button>
      ${list.length ? `<button class="btn" data-act="exportCSV">${ic('down')}CSV exportieren</button>` : ''}
      ${list.length > 8 ? `<input type="search" placeholder="Suchen…" data-bind="q" value="${esc(ui.q || '')}" class="grow" aria-label="Spieler suchen">` : ''}
    </div>
  </section>
  ${list.length ? `<section class="card flush"><ul class="plist">${shown.map(p => {
    const s = st[p.id];
    return `<li class="${p.active === false ? 'inactive' : ''}"><button class="prow" data-act="editPlayer" data-id="${p.id}">
      <span class="nr-badge">${esc(p.nr ?? '–')}</span><span class="pname">${esc(p.name)}${p.active === false ? ' <small>(inaktiv)</small>' : ''}</span>${posBadge(p.pos)}
      <span class="pstat">${s ? `${s.games} Sp · ${mins(s.secs)}′${s.goals ? ` · ${s.goals} ${ic('ball', 'xs')}` : ''}${s.assists ? ` · ${s.assists} ${ic('assist', 'xs')}` : ''}` : ''}</span></button></li>`;
  }).join('')}</ul></section>`
  : `<section class="empty">${ic('users', 'xl')}<p>Noch keine Spieler. Trage sie oben ein oder importiere eine CSV-Liste (z. B. aus Excel: Nummer; Name; Position).</p></section>`}`;
}

export const forms = {
  addPlayer(fd, ctx, f) {
    const name = fd.get('name').trim(); if (!name) return;
    const nr = fd.get('nr').trim();
    if (nr && ctx.S.players.some(p => String(p.nr) === nr)) toast(`Achtung: Nummer ${nr} ist schon vergeben`);
    ctx.S.players.push({ id: uid(), nr: nr ? +nr : null, name, pos: fd.get('pos'), active: true });
    ctx.commit();
    document.querySelector('form[data-form=addPlayer] [name=nr]')?.focus();
  },
  savePlayer(fd, ctx) {
    const p = playerById(ctx.S, ctx.ui.sheet.id); if (!p) return;
    const nr = fd.get('nr').trim();
    p.name = fd.get('name').trim() || p.name; p.nr = nr ? +nr : null; p.pos = fd.get('pos'); p.active = fd.get('active') === 'on';
    ctx.close(); ctx.commit();
  },
  importCSV(fd, ctx) {
    const rows = parseCSV(fd.get('csv'));
    if (!rows.length) return toast('Keine Spieler erkannt');
    let add = 0, upd = 0;
    for (const r of rows) {
      const ex = ctx.S.players.find(p => p.name.toLowerCase() === r.name.toLowerCase());
      if (ex) { if (r.nr != null) ex.nr = r.nr; if (r.pos) ex.pos = r.pos; upd++; }
      else { ctx.S.players.push({ id: uid(), ...r, active: true }); add++; }
    }
    ctx.close(); ctx.commit();
    toast(`${add} neu, ${upd} aktualisiert`);
  },
};

export const actions = {
  editPlayer: (el, ctx) => ctx.open({ kind: 'player', id: el.dataset.id }),
  openImport: (el, ctx) => ctx.open({ kind: 'import' }),
  exportCSV: (el, ctx) => download('kader.csv', '﻿' + toCSV([...ctx.S.players].sort(byNumber)), 'text/csv'),
  delPlayer(el, ctx) {
    const id = ctx.ui.sheet.id;
    const used = ctx.S.matches.some(m => m.teams.some(t => t.squad.includes(id)));
    if (used) { const p = playerById(ctx.S, id); p.active = false; toast('Spieler kommt in Spielen vor und wurde deshalb nur auf inaktiv gesetzt'); }
    else ctx.S.players = ctx.S.players.filter(p => p.id !== id);
    ctx.close(); ctx.commit();
  },
};

export const binds = {
  q(el, ctx) { ctx.ui.q = el.value; ctx.render(); },
  csvFile(el) {
    const f = el.files?.[0]; if (!f) return;
    f.text().then(t => { const ta = el.form.querySelector('textarea'); ta.value = t; ta.dispatchEvent(new Event('input', { bubbles: true })); });
  },
  csvPreview(el) {
    const rows = parseCSV(el.value);
    el.form.querySelector('.preview').innerHTML = rows.length ? `${rows.length} Spieler erkannt: ${rows.slice(0, 6).map(r => esc((r.nr != null ? r.nr + ' ' : '') + r.name + (r.pos ? ` (${r.pos})` : ''))).join(', ')}${rows.length > 6 ? ' …' : ''}` : '';
  },
};

export const sheets = {
  player(ctx, s) {
    const p = playerById(ctx.S, s.id); if (!p) return null;
    return `<form data-form="savePlayer"><h2>Spieler bearbeiten</h2>
      <div class="grid2"><label>Nummer<input name="nr" inputmode="numeric" value="${esc(p.nr ?? '')}"></label><label>Position${posSelect(p.pos)}</label></div>
      <label>Name<input name="name" value="${esc(p.name)}" required></label>
      <label class="check"><input type="checkbox" name="active"${p.active !== false ? ' checked' : ''}> Aktiv (erscheint in der Kaderauswahl)</label>
      <div class="sheet-acts"><button type="button" class="btn danger" data-act="delPlayer">${ic('trash')}Löschen</button><span class="grow"></span>
      <button type="button" class="btn" data-act="closeSheet">Abbrechen</button><button class="btn primary">Speichern</button></div></form>`;
  },
  import() {
    return `<form data-form="importCSV"><h2>Kader aus CSV importieren</h2>
      <p class="mute">Datei wählen oder Liste einfügen. Pro Zeile ein Spieler, z. B. <code>7;Max Muster;MF</code>. Trennzeichen, Kopfzeile und Reihenfolge werden erkannt. Vorhandene Namen werden aktualisiert.</p>
      <input type="file" accept=".csv,.txt,text/csv,text/plain" data-bind="csvFile">
      <textarea name="csv" rows="7" data-bind="csvPreview" placeholder="Nummer;Name;Position&#10;1;Lena Keller;TW&#10;4;Tom Berger;ABW"></textarea>
      <p class="preview mute"></p>
      <div class="sheet-acts"><span class="grow"></span><button type="button" class="btn" data-act="closeSheet">Abbrechen</button><button class="btn primary">Importieren</button></div></form>`;
  },
};
