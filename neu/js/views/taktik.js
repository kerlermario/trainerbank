import { esc, ic, toast } from '../ui.js';
import { allFormations, formationById, uid, slotGroup } from '../model.js';
import { pitch, fromPitch } from '../pitch.js';

const LABELS = ['TW', 'LV', 'IV', 'RV', 'LIB', 'DM', 'LM', 'ZM', 'RM', 'OM', 'LA', 'ST', 'RA'];

export function render({ S, ui }) {
  const size = ui.tsize || 11;
  const list = allFormations(S).filter(f => f.size === size);
  const f = formationById(S, ui.tform) && formationById(S, ui.tform).size === size ? formationById(S, ui.tform) : list[0];
  ui.tform = f.id;
  const groups = { ABW: 0, MF: 0, ANG: 0 }; f.slots.forEach(s => { const g = slotGroup(s.l); if (g in groups) groups[g]++; });
  return `
  <header class="page-h"><h1>Taktik</h1><p class="sub">Grundformationen ansehen und eigene anlegen</p></header>
  <div class="seg" role="group" aria-label="Spielform">${[11, 7, 5].map(n => `<button aria-pressed="${size === n}" data-act="tsize" data-n="${n}">${n} gegen ${n}</button>`).join('')}</div>
  <div class="chips scroll">${list.map(x => `<button class="pchip${x.id === f.id ? ' on' : ''}" data-act="tform" data-id="${x.id}">${esc(x.name)}${x.preset ? '' : ' ★'}</button>`).join('')}</div>
  <section class="card">
    <div class="row between wrap"><h2>${ic('board')}${esc(f.name)}</h2><span class="count">${groups.ABW} Abwehr · ${groups.MF} Mittelfeld · ${groups.ANG} Angriff</span></div>
    ${f.preset ? '' : `<p class="hint">${ic('bulb')}Positionen ziehen zum Verschieben, antippen zum Umbenennen.</p>`}
    <div class="pitch-wrap" id="tpitch-wrap">${pitch(f.slots, [], { act: f.preset ? null : 'tslot', drag: !f.preset, id: 'tpitch' })}</div>
    ${f.preset ? `${f.note ? `<p>${esc(f.note)}</p>` : ''}<button class="btn primary wide" data-act="tcopy">${ic('copy')}Als eigene Formation bearbeiten</button>`
    : `<label>Name<input data-bind="tname" data-on="change" value="${esc(f.name)}"></label>
       <label>Taktische Idee, Laufwege, Aufgaben<textarea data-bind="tnote" rows="4" placeholder="z. B. Außenverteidiger schieben bei Ballbesitz hoch, Sechser sichert ab.">${esc(f.note || '')}</textarea></label>
       <div class="row gap"><button class="btn" data-act="tcopy">${ic('copy')}Kopieren</button><span class="grow"></span><button class="btn danger" data-act="tdel">${ic('trash')}Löschen</button></div>`}
  </section>`;
}

export function mounted(ctx, root) {
  const svg = root.querySelector('#tpitch');
  const f = formationById(ctx.S, ctx.ui.tform);
  if (!svg || !f || f.preset) return;
  let i = null, moved = false, start = null;
  svg.addEventListener('pointerdown', e => {
    const g = e.target.closest('[data-i]'); if (!g) return;
    i = +g.dataset.i; moved = false; start = [e.clientX, e.clientY];
    svg.setPointerCapture(e.pointerId); e.preventDefault();
  });
  svg.addEventListener('pointermove', e => {
    if (i == null) return;
    if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6) return;
    moved = true;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const p = fromPitch(pt.x, pt.y);
    f.slots[i].x = p.x; f.slots[i].y = p.y;
    const g = svg.querySelector(`[data-i="${i}"]`);
    g.setAttribute('transform', `translate(${pt.x.toFixed(2)} ${(101 - p.y * 0.95).toFixed(2)})`);
  });
  const up = () => { if (i == null) return; if (moved) { ctx.commit({ quiet: true }); svg.dataset.justDragged = '1'; setTimeout(() => delete svg.dataset.justDragged, 50); } i = null; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
}

export const actions = {
  tsize(el, ctx) { ctx.ui.tsize = +el.dataset.n; ctx.ui.tform = null; ctx.render(); },
  tform(el, ctx) { ctx.ui.tform = el.dataset.id; ctx.render(); },
  tcopy(el, ctx) {
    const f = formationById(ctx.S, ctx.ui.tform);
    const n = { id: 'c-' + uid(), name: f.name + ' (eigene)', size: f.size, note: f.note || '', slots: f.slots.map(s => ({ ...s })) };
    ctx.S.formations.push(n); ctx.ui.tform = n.id; ctx.commit(); toast('Kopie angelegt, jetzt anpassen');
  },
  tdel(el, ctx) {
    const id = ctx.ui.tform;
    if (ctx.S.matches.some(m => m.teams.some(t => t.formation === id || t.opp.formation === id))) return toast('Formation wird in Spielen verwendet');
    if (ctx.ui.confirm !== 'tdel') { ctx.ui.confirm = 'tdel'; el.textContent = 'Wirklich löschen?'; return; }
    ctx.ui.confirm = null; ctx.S.formations = ctx.S.formations.filter(f => f.id !== id); ctx.ui.tform = null; ctx.commit();
  },
  tslot(el, ctx) { if (document.querySelector('#tpitch')?.dataset.justDragged) return; ctx.open({ kind: 'slotLabel', i: +el.dataset.i }); },
  tlabel(el, ctx) { const f = formationById(ctx.S, ctx.ui.tform); f.slots[ctx.ui.sheet.i].l = el.dataset.l; ctx.close(); ctx.commit(); },
};

export const binds = {
  tname(el, ctx) { const f = formationById(ctx.S, ctx.ui.tform); f.name = el.value.trim() || f.name; ctx.commit(); },
  tnote(el, ctx) { const f = formationById(ctx.S, ctx.ui.tform); f.note = el.value; ctx.commit({ quiet: true }); },
};

export const sheets = {
  slotLabel(ctx, s) {
    const f = formationById(ctx.S, ctx.ui.tform);
    return `<h2>Position benennen</h2><div class="chips">${LABELS.map(l => `<button class="pchip${f.slots[s.i].l === l ? ' on' : ''}" data-act="tlabel" data-l="${l}"><small class="g-${slotGroup(l)}">${l}</small></button>`).join('')}</div>
      <div class="sheet-acts"><span class="grow"></span><button class="btn" data-act="closeSheet">Schließen</button></div>`;
  },
};
