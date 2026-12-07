// Spielfeld als SVG (maßstabsgetreu 68 × 105). Eigene Mannschaft spielt von unten nach oben.
import { esc } from './ui.js';
import { slotGroup } from './model.js';

const W = 68, H = 105;
const X = x => 5 + x * 0.58;
const YFULL = y => 101 - y * 0.95;
const YOWN = y => 101.5 - y * 0.47;
const YOPP = y => 3.5 + y * 0.47;
export const toPitch = (x, y) => ({ x: X(x), y: YFULL(y) });
export const fromPitch = (px, py) => ({ x: Math.round(Math.max(0, Math.min(100, (px - 5) / 0.58))), y: Math.round(Math.max(0, Math.min(100, (101 - py) / 0.95))) });

const short = n => { const s = String(n || '').trim().split(/\s+/); return s.length > 1 ? s[0] + ' ' + s[s.length - 1][0] + '.' : s[0] || ''; };

function lines() {
  return `<rect x="0" y="0" width="${W}" height="${H}" class="turf"/>
  ${Array.from({ length: 7 }, (_, i) => `<rect x="0" y="${i * 15}" width="${W}" height="7.5" class="stripe"/>`).join('')}
  <g class="chalk"><rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}"/><line x1="1.5" y1="${H / 2}" x2="${W - 1.5}" y2="${H / 2}"/>
  <circle cx="${W / 2}" cy="${H / 2}" r="9.15"/><circle cx="${W / 2}" cy="${H / 2}" r=".6" class="dot"/>
  <rect x="${W / 2 - 20.16}" y="1.5" width="40.32" height="16.5"/><rect x="${W / 2 - 9.16}" y="1.5" width="18.32" height="5.5"/>
  <rect x="${W / 2 - 20.16}" y="${H - 18}" width="40.32" height="16.5"/><rect x="${W / 2 - 9.16}" y="${H - 7}" width="18.32" height="5.5"/>
  <path d="M${W / 2 - 7.3} 18 A9.15 9.15 0 0 0 ${W / 2 + 7.3} 18"/><path d="M${W / 2 - 7.3} ${H - 18} A9.15 9.15 0 0 1 ${W / 2 + 7.3} ${H - 18}"/>
  <rect x="${W / 2 - 3.66}" y="-.5" width="7.32" height="2" class="goal"/><rect x="${W / 2 - 3.66}" y="${H - 1.5}" width="7.32" height="2" class="goal"/></g>`;
}

/**
 * slots: [{l,x,y}], players: [{nr,name,meta,cls}|null] passend zu slots
 * opts: { act, opp: {slots, labels}, selected, drag }
 */
export function pitch(slots, players = [], opts = {}) {
  const both = !!opts.opp;
  const Y = both ? YOWN : YFULL;
  const own = slots.map((s, i) => {
    const p = players[i];
    const g = slotGroup(s.l) || 'X';
    const x = X(s.x), y = Y(s.y);
    const sel = opts.selected === i ? ' sel' : '';
    const act = opts.act ? ` data-act="${opts.act}" data-i="${i}" role="button" tabindex="0" aria-label="${esc(s.l + (p ? ': ' + p.name : ': frei'))}"` : '';
    const body = p
      ? `<circle r="4.3" class="chip g-${g}${p.cls ? ' ' + p.cls : ''}"/><text class="nr" dy="1.5">${esc(p.nr ?? '')}</text>
         <text class="nm" y="7.6">${esc(short(p.name))}</text>${p.meta ? `<text class="meta" y="10.4">${esc(p.meta)}</text>` : ''}`
      : `<circle r="4.3" class="chip empty g-${g}"/><text class="pl" dy="1.2">${esc(s.l)}</text>`;
    return `<g class="slot${sel}${opts.drag ? ' drag' : ''}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"${act}>${body}${p ? `<text class="lb" y="-5.6">${esc(s.l)}</text>` : ''}</g>`;
  }).join('');
  const opp = both ? opts.opp.slots.map((s, i) => {
    const k = opts.opp.labels?.[i];
    return `<g class="slot opp" transform="translate(${X(100 - s.x).toFixed(2)} ${YOPP(s.y).toFixed(2)})"><circle r="3.6" class="chip opp"/><text class="pl" dy="1.1">${esc(k || s.l)}</text></g>`;
  }).join('') : '';
  return `<svg class="pitch${both ? ' both' : ''}" viewBox="-1 -1 ${W + 2} ${H + 2}" ${opts.id ? `id="${opts.id}"` : ''} role="img" aria-label="Spielfeld">${lines()}${opp}${own}</svg>`;
}
