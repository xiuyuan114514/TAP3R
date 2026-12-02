// Motivation chart: ATE of a constant write rate relative to the best constant at each horizon T (data/horizon.json, from the
// paper's write_less.json).  All horizons are drawn; the selected one is highlighted with its best rate (star) and the
// reference methods; the chart steps through the horizons until the reader picks one.
document.addEventListener('DOMContentLoaded', async () => {
  const svg = document.getElementById('horizon-chart');
  const bar = document.getElementById('horizon-buttons');
  if (!svg) return;
  const D = await (await fetch('./static/data/horizon.json')).json();
  const NS = 'http://www.w3.org/2000/svg';
  const W = 900, H = 400, M = {l: 78, r: 190, t: 22, b: 52};
  const rates = D.rates, HZ = D.horizons;
  const x = r => M.l + (Math.log(r) - Math.log(rates[0])) / (Math.log(rates[rates.length - 1]) - Math.log(rates[0])) * (W - M.l - M.r);
  const YMIN = 0.95, YMAX = 5;                                   // log scale
  const y = v => M.t + (1 - (Math.log(Math.min(v, YMAX)) - Math.log(YMIN)) / (Math.log(YMAX) - Math.log(YMIN))) * (H - M.t - M.b);
  const shade = i => { const a = 0.25 + 0.75 * i / (HZ.length - 1); return `rgba(34,34,34,${a})`; };
  const el = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const css = getComputedStyle(document.documentElement);
  const C = {cut3r: css.getPropertyValue('--c-cut3r').trim(), ttt3r: css.getPropertyValue('--c-ttt3r').trim(), tap3r: css.getPropertyValue('--c-tap3r').trim()};

  // axes
  [1, 1.5, 2, 3, 4, 5].forEach(v => {
    el('line', {x1: M.l, x2: W - M.r, y1: y(v), y2: y(v), stroke: '#eee'});
    el('text', {x: M.l - 8, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#666'}).textContent = v === 1 ? '1 (best)' : `${v}×`;
  });
  rates.forEach(r => {
    el('line', {x1: x(r), x2: x(r), y1: H - M.b, y2: H - M.b + 5, stroke: '#999'});
    el('text', {x: x(r), y: H - M.b + 20, 'text-anchor': 'middle', 'font-size': 13, fill: '#666'}).textContent = r;
  });
  el('line', {x1: M.l, x2: W - M.r, y1: H - M.b, y2: H - M.b, stroke: '#999'});
  el('text', {x: (M.l + W - M.r) / 2, y: H - 10, 'text-anchor': 'middle', 'font-size': 14, fill: '#333'}).textContent = 'constant write rate r (log scale)';
  const yl = el('text', {x: 18, y: (M.t + H - M.b) / 2, 'text-anchor': 'middle', 'font-size': 14, fill: '#333', transform: `rotate(-90 18 ${(M.t + H - M.b) / 2})`});
  yl.textContent = 'ATE / best constant at this T';

  // curves
  const curves = HZ.map((h, i) => {
    const best = Math.min(...h.const);
    const g = el('g', {});
    const pts = h.const.map((v, j) => `${x(rates[j])},${y(v / best)}`).join(' ');
    const line = el('polyline', {points: pts, fill: 'none', stroke: shade(i), 'stroke-width': 2}, g);
    const j = h.const.indexOf(best);
    const star = el('text', {x: x(rates[j]), y: y(1) + 7, 'text-anchor': 'middle', 'font-size': 22, fill: shade(i)}, g); star.textContent = '★';
    const lab = el('text', {x: W - M.r + 8, y: y(Math.min(h.const[h.const.length - 1] / best, YMAX)) + 4, 'font-size': 13, fill: shade(i)}, g);
    lab.textContent = `T = ${h.T}`;
    return {g, line, star, lab, best, h};
  });
  // reference lines for the selected horizon
  const refs = {};
  [['cut3r', 'CUT3R'], ['ttt3r', 'TTT3R'], ['schedule', 'annealed']].forEach(([k, name]) => {
    const color = k === 'schedule' ? C.tap3r : C[k];
    const g = el('g', {});
    const ln = el('line', {x1: M.l, x2: W - M.r, stroke: color, 'stroke-width': 2, 'stroke-dasharray': '6 5'}, g);
    const tx = el('text', {x: M.l + 8, 'text-anchor': 'start', 'font-size': 13, fill: color, 'font-weight': 600,
                          'paint-order': 'stroke', stroke: '#fff', 'stroke-width': 4, 'stroke-linejoin': 'round'}, g);
    refs[k] = {g, ln, tx, name};
  });

  const readout = document.createElement('div'); readout.className = 'readout'; svg.parentNode.insertBefore(readout, svg.nextSibling);
  let sel = 0, auto = true;
  const show = i => {
    sel = i;
    curves.forEach((c, k) => {
      c.g.setAttribute('opacity', k === i ? 1 : 0.18);
      c.line.setAttribute('stroke-width', k === i ? 3.5 : 2);
    });
    const c = curves[i], h = c.h;
    let stack = 0;
    Object.entries(refs).forEach(([k, r]) => {
      const v = h[k] / c.best, yy = y(v), off = v > YMAX;
      r.ln.setAttribute('y1', yy); r.ln.setAttribute('y2', yy);
      r.ln.setAttribute('visibility', off ? 'hidden' : 'visible');
      r.tx.setAttribute('y', off ? M.t + 14 + 16 * (stack++) : yy + (k === 'schedule' ? 17 : -7));
      r.tx.setAttribute('x', off ? W - M.r - 6 : M.l + 8); r.tx.setAttribute('text-anchor', off ? 'end' : 'start');
      r.tx.textContent = `${r.name} ${(v).toFixed(2)}×${off ? ' ↑' : ''}`;
    });
    bar.querySelectorAll('button').forEach((b, k) => b.classList.toggle('is-active', k === i));
    const r = rates[h.const.indexOf(c.best)];
    readout.innerHTML = `T = ${h.T} (${h.n} streams): best constant r = <b>${r}</b> (ATE ${c.best.toFixed(3)} m) &middot; annealed ${h.schedule.toFixed(3)} m &middot; TTT3R ${h.ttt3r.toFixed(3)} m &middot; CUT3R ${h.cut3r.toFixed(3)} m`;
  };
  HZ.forEach((h, i) => {
    const b = document.createElement('button'); b.className = 'button is-small'; b.textContent = h.T;
    b.addEventListener('click', () => { auto = false; show(i); }); bar.appendChild(b);
  });
  show(0);
  const timer = setInterval(() => { if (!auto) { clearInterval(timer); return; } show((sel + 1) % HZ.length); }, 1800);
});
