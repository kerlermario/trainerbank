import { esc, ic, mins } from '../ui.js';
import { seasonStats, playerById, byNumber, score, resultOf } from '../model.js';

const COLS = [['name', 'Spieler'], ['games', 'Sp.'], ['starts', 'Start'], ['secs', 'Min.'], ['avg', 'Ø'], ['goals', 'Tore'], ['assists', 'Vorl.']];

export function render({ S, ui }) {
  const st = seasonStats(S);
  const sort = ui.ssort || 'secs';
  const rows = S.players.filter(p => p.active !== false || st[p.id]).map(p => {
    const s = st[p.id] || { games: 0, starts: 0, secs: 0, goals: 0, assists: 0 };
    return { p, ...s, avg: s.games ? s.secs / s.games : 0 };
  });
  rows.sort((a, b) => sort === 'name' ? byNumber(a.p, b.p) : (b[sort] - a[sort]) || byNumber(a.p, b.p));
  const done = S.matches.filter(m => m.clock.done || m.clock.started);
  const maxSecs = Math.max(1, ...rows.map(r => r.secs));
  const scorers = rows.filter(r => r.goals || r.assists).sort((a, b) => (b.goals + b.assists) - (a.goals + a.assists) || b.goals - a.goals).slice(0, 5);
  const form = [...S.matches].filter(m => m.clock.done).sort((a, b) => (a.date || '').localeCompare(b.date || '')).slice(-8).flatMap(m => m.teams.map(t => resultOf(score(t))));
  return `
  <header class="page-h"><h1>Statistik</h1><p class="sub">${done.length} Spiele ausgewertet</p></header>
  ${!done.length ? `<section class="empty">${ic('chart', 'xl')}<p>Sobald Spiele erfasst sind, siehst du hier Einsatzminuten, Tore und Vorlagen der Saison.</p></section>` : `
  ${form.length ? `<section class="card"><h2>${ic('chart')}Form (letzte Spiele)</h2><div class="form-row">${form.map(r => `<span class="fbadge r-${r}">${r}</span>`).join('')}</div></section>` : ''}
  ${scorers.length ? `<section class="card"><h2>${ic('ball')}Scorer</h2><ol class="scorers">${scorers.map(r => `<li><span class="grow">${esc(r.p.name)}</span><b>${r.goals}</b> Tore · <b>${r.assists}</b> Vorl.</li>`).join('')}</ol></section>` : ''}
  <section class="card flush"><div class="tscroll"><table class="stable"><thead><tr>${COLS.map(([k, l]) => `<th class="${k === 'name' ? '' : 'num'}"><button data-act="ssort" data-k="${k}" aria-pressed="${sort === k}">${l}${sort === k ? ' ▾' : ''}</button></th>`).join('')}</tr></thead>
  <tbody>${rows.map(r => `<tr><td><span class="bar" style="--w:${Math.round(r.secs / maxSecs * 100)}%"></span>${esc(r.p.nr != null ? r.p.nr + ' ' : '')}${esc(r.p.name)}</td><td class="num">${r.games}</td><td class="num">${r.starts}</td><td class="num"><b>${mins(r.secs)}</b></td><td class="num">${mins(r.avg)}</td><td class="num">${r.goals || ''}</td><td class="num">${r.assists || ''}</td></tr>`).join('')}</tbody></table></div></section>
  <p class="mute center small">Balken zeigen die Einsatzminuten im Vergleich. So siehst du schnell, wer mehr Spielzeit braucht.</p>`}`;
}

export const actions = { ssort(el, ctx) { ctx.ui.ssort = el.dataset.k; ctx.render(); } };
