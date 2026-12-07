import { esc, ic, toast, download } from '../ui.js';
import { normalize, readOldApp, fromV1, emptyState } from '../store.js';

export function render(ctx) {
  const { S } = ctx;
  const old = readOldApp();
  return `
  <header class="page-h"><h1>Einstellungen</h1></header>
  <section class="card"><h2>${ic('shield')}Team</h2>
    <label>Name der Mannschaft<input data-bind="teamName" data-on="change" value="${esc(S.team.name)}" placeholder="z. B. FC Beispiel U13"></label></section>
  <section class="card"><h2>${ic('down')}App installieren</h2>
    ${ctx.standalone ? '<p>Läuft bereits als installierte App. Sie funktioniert auch ohne Internet.</p>'
    : `<p>Als App auf dem Startbildschirm: startet im Vollbild und funktioniert am Spielfeldrand ohne Internet.</p><button class="btn primary" data-act="install">${ic('down')}Installieren</button>`}</section>
  <section class="card"><h2>${ic('save')}Sicherung</h2>
    <p class="mute">Alle Daten liegen nur auf diesem Gerät. Lade regelmäßig eine Sicherung herunter, um sie auf ein anderes Gerät zu übertragen oder bei Verlust wiederherzustellen. Sicherungen der bisherigen Trainerbank werden ebenfalls erkannt.</p>
    <div class="row gap wrap"><button class="btn" data-act="backup">${ic('down')}Sicherung herunterladen</button>
    <label class="btn">${ic('upload')}Sicherung laden<input type="file" accept=".json,application/json" data-bind="restore" hidden></label></div>
    ${old ? `<hr><p>Daten der bisherigen Trainerbank gefunden (${old.players?.length || 0} Spieler, ${old.matches?.length || 0} Spiele).</p><button class="btn" data-act="importOld2">${ic('upload')}Von bisheriger Version übernehmen</button>` : ''}
  </section>
  <section class="card"><h2>${ic('trash')}Alles zurücksetzen</h2><p class="mute">Löscht Kader, Spiele und eigene Formationen auf diesem Gerät.</p>
    <button class="btn danger" data-act="wipe">${ctx.ui.confirm === 'wipe' ? 'Wirklich alles löschen?' : 'Alle Daten löschen'}</button></section>
  <p class="mute center small">Trainerbank 2 · offline-fähige Web-App · Daten bleiben auf dem Gerät</p>`;
}

export const actions = {
  install: (el, ctx) => ctx.install(),
  backup(el, ctx) { download(`trainerbank-sicherung-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(ctx.S, null, 1), 'application/json'); toast('Sicherung gespeichert'); },
  importOld2(el, ctx) {
    if (ctx.S.players.length || ctx.S.matches.length) { if (ctx.ui.confirm !== 'old') { ctx.ui.confirm = 'old'; el.textContent = 'Ersetzt die aktuellen Daten. Sicher?'; return; } }
    ctx.ui.confirm = null; const team = ctx.S.team; ctx.S = { ...fromV1(readOldApp()), team }; ctx.ui.offerImport = false; ctx.commit(); toast('Übernommen');
  },
  wipe(el, ctx) { if (ctx.ui.confirm !== 'wipe') { ctx.ui.confirm = 'wipe'; return ctx.render(); } ctx.ui.confirm = null; ctx.S = emptyState(); ctx.S.upd = 1; ctx.commit(); toast('Alle Daten gelöscht'); },
};

export const binds = {
  teamName(el, ctx) { ctx.S.team.name = el.value.trim() || 'Mein Team'; ctx.commit(); },
  async restore(el, ctx) {
    const f = el.files?.[0]; if (!f) return;
    try { const S = normalize(JSON.parse(await f.text())); ctx.S = S; ctx.commit(); toast(`Geladen: ${S.players.length} Spieler, ${S.matches.length} Spiele`); }
    catch (e) { toast('Datei ist keine gültige Sicherung'); }
    el.value = '';
  },
};

export const sheets = {
  installhelp() {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return `<h2>App installieren</h2>${ios
      ? '<ol><li>Unten in Safari auf <b>Teilen</b> tippen.</li><li><b>Zum Home-Bildschirm</b> wählen.</li><li>Mit <b>Hinzufügen</b> bestätigen.</li></ol>'
      : '<ol><li>Browser-Menü öffnen (⋮ oder Teilen).</li><li><b>App installieren</b> oder <b>Zum Startbildschirm</b> wählen.</li></ol><p class="mute">Am PC in Chrome oder Edge: Installieren-Symbol rechts in der Adressleiste.</p>'}
      <div class="sheet-acts"><span class="grow"></span><button class="btn primary" data-act="closeSheet">Verstanden</button></div>`;
  },
};
