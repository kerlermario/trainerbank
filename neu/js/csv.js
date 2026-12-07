// CSV-Import für den Kader. Erkennt Trennzeichen (; , Tab), Kopfzeile und Spaltenreihenfolge.
import { normPos } from './model.js';

function splitLine(line, d) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === d) { out.push(cur.trim()); cur = ''; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}

const HEAD = { nr: /^(nr|nummer|rückennummer|rueckennummer|trikot|#|no)\.?$/i, name: /^(name|spieler|spielername)$/i, first: /^(vorname|first)$/i, last: /^(nachname|familienname|last)$/i, pos: /^(pos|position|rolle)$/i };

export function parseCSV(text) {
  const lines = String(text || '').replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return [];
  const d = ['\t', ';', ','].map(c => [c, lines.slice(0, 5).reduce((n, l) => n + l.split(c).length - 1, 0)]).sort((a, b) => b[1] - a[1])[0];
  const delim = d[1] ? d[0] : '\u0000';
  let rows = lines.map(l => splitLine(l, delim));
  // Kopfzeile erkennen
  let map = null;
  const h = rows[0].map(c => c.trim());
  if (h.some(c => Object.values(HEAD).some(r => r.test(c)))) {
    map = {};
    h.forEach((c, i) => { for (const [k, r] of Object.entries(HEAD)) if (r.test(c) && map[k] == null) map[k] = i; });
    rows = rows.slice(1);
  }
  const out = [];
  for (const r of rows) {
    let nr = null, name = '', pos = '';
    if (map) {
      const n = map.nr != null ? r[map.nr] : '';
      nr = /^\d{1,3}$/.test(n || '') ? +n : null;
      name = map.name != null ? r[map.name] : [map.first != null ? r[map.first] : '', map.last != null ? r[map.last] : ''].join(' ');
      pos = normPos(map.pos != null ? r[map.pos] : '');
    } else {
      const rest = [];
      for (const c of r) {
        if (!c) continue;
        if (nr == null && /^\d{1,3}$/.test(c)) nr = +c;
        else if (!pos && normPos(c)) pos = normPos(c);
        else rest.push(c);
      }
      name = rest.join(' ');
    }
    name = (name || '').replace(/\s+/g, ' ').trim();
    if (name) out.push({ nr, name, pos });
  }
  return out;
}

export const toCSV = players => 'Nummer;Name;Position\n' + players.map(p => [p.nr ?? '', `"${p.name.replace(/"/g, '""')}"`, p.pos || ''].join(';')).join('\n');
