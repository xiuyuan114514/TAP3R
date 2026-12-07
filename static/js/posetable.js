// "Camera pose on four benchmarks": two headline tiles + one metric at a time in a table with an in-cell bar under every value.
// Motion follows the stream-length chart above: when the block scrolls into view the bars grow from the left (ease-out, 1.3 s,
// rows staggered) and the tile numbers count up; switching ATE / ARE slides every bar to its new length.
// Numbers are the strings of the paper table; Avg. is the geometric mean across the four sets, as printed.
document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('ptable'); if (!root) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const M = [  // order and colours = the stream-length chart
    {k: 'cut3r', n: 'CUT3R', c: '#A9ACB3'}, {k: 'ttt3r', n: 'TTT3R', c: '#E8B04A'}, {k: 'filt3r', n: 'FILT3R', c: '#5BAEDD'},
    {k: 'recal3r', n: 'ReCal3R', c: '#8A55B5'}, {k: 'ttsa3r', n: 'TTSA3R', c: '#2E8F6B'}, {k: 'tap3r', n: 'TAP3R', c: '#E0457B'}];
  const DS = ['ScanNet', 'TUM-dyn', '7-Scenes', 'Bonn', 'Avg.'];
  const V = {
    ATE: {unit: ' m', name: 'ATE', long: 'Trajectory error (ATE)', s: {cut3r: '0.734 0.177 0.623 0.347 0.409', ttt3r: '0.431 0.110 0.431 0.283 0.276',
      filt3r: '0.269 0.0655 0.184 0.139 0.146', recal3r: '0.217 0.0639 0.145 0.111 0.122', ttsa3r: '0.357 0.0943 0.324 0.214 0.220', tap3r: '0.167 0.0514 0.0985 0.0982 0.0955'}},
    ARE: {unit: '°', name: 'ARE', long: 'Rotation error (ARE)', s: {cut3r: '46.7 13.4 29.87 32.91 28.01', ttt3r: '21.03 6.62 16.88 13.07 13.24',
      filt3r: '10.5 4.43 5.22 5.59 6.07', recal3r: '8.26 3.33 4.23 4.81 4.86', ttsa3r: '14.88 5.01 10.27 7.75 8.78', tap3r: '5.42 1.77 3.04 4.47 3.38'}}};
  for (const m in V) { V[m].t = {}; V[m].d = {}; for (const k in V[m].s) { V[m].t[k] = V[m].s[k].split(' '); V[m].d[k] = V[m].t[k].map(Number); } }
  const minus = v => (v < 0 ? '−' : '+') + Math.abs(v);
  const pct = (a, b) => Math.round(100 * (a / b - 1));
  const bestPrior = (m, j) => M.filter(x => x.k !== 'tap3r' && x.k !== 'cut3r').map(x => ({x, v: V[m].d[x.k][j]})).reduce((a, b) => b.v < a.v ? b : a);
  const tilesBox = root.querySelector('.pt-tiles'), tbl = root.querySelector('.pt-tbl');
  let m = 'ATE', shown = false;

  // tiles: average over the four sets, TAP3R against the best prior method and against CUT3R
  if (tilesBox) tilesBox.innerHTML = ['ATE', 'ARE'].map(mm => { const b = bestPrior(mm, 4), t = V[mm].d.tap3r[4];
    return `<div class="pt-tile"><div class="k">${V[mm].long}, average of 4 sets</div><div class="big" data-to="${pct(t, b.v)}">${minus(pct(t, b.v))}%</div>` +
      `<div class="s">vs the best prior method (${b.x.n})<br>${minus(pct(t, V[mm].d.cut3r[4]))}% vs CUT3R · TAP3R ${V[mm].t.tap3r[4]}${V[mm].unit}</div></div>`; }).join('');

  // table skeleton built once; values and bar widths are filled per metric so the bars can slide between metrics
  tbl.innerHTML = `<table><thead><tr><th>Method</th>${DS.map((d, j) => `<th${j === 4 ? ' class="avg"' : ''}>${d}</th>`).join('')}</tr></thead><tbody>` +
    M.map(x => `<tr${x.k === 'tap3r' ? ' class="ours"' : ''}><td class="mn"><i style="background:${x.c}"></i>${x.n}</td>` +
      DS.map((_, j) => `<td${j === 4 ? ' class="avg"' : ''} data-k="${x.k}" data-j="${j}"><span class="v"></span><span class="cb"><span style="background:${x.c}"></span></span></td>`).join('') + '</tr>').join('') +
    '</tbody></table>';
  const cells = Array.from(tbl.querySelectorAll('td[data-k]'));
  const fill = () => {
    const mx = DS.map((_, j) => Math.max(...M.map(x => V[m].d[x.k][j]))), mn = DS.map((_, j) => Math.min(...M.map(x => V[m].d[x.k][j])));
    cells.forEach(td => { const k = td.dataset.k, j = +td.dataset.j, v = V[m].d[k][j], s = td.querySelector('.v');
      s.textContent = V[m].t[k][j]; s.classList.toggle('best', v === mn[j]);
      td.dataset.w = (100 * v / mx[j]).toFixed(1); if (shown) td.querySelector('.cb span').style.width = td.dataset.w + '%'; });
    root.querySelector('.pt-unit').textContent = m === 'ATE' ? 'ATE (m), lower is better' : 'ARE (°), lower is better';
  };
  fill();

  // entrance: bars grow row by row, tile numbers count up from 0
  const enter = () => {
    if (shown) return; shown = true;
    const bars = cells.map(td => [td.querySelector('.cb span'), +td.dataset.w, M.findIndex(x => x.k === td.dataset.k)]);
    const nums = tilesBox ? Array.from(tilesBox.querySelectorAll('.big')) : [];
    if (reduce) { bars.forEach(([b, w]) => { b.style.width = w + '%'; }); root.classList.add('pt-live'); return; }
    const t0 = performance.now(), dur = 1300, lag = 90;
    const f = t => {
      let done = true;
      bars.forEach(([b, w, r]) => { const p = Math.max(0, Math.min((t - t0 - r * lag) / dur, 1)); if (p < 1) done = false; b.style.width = (w * (1 - Math.pow(1 - p, 3))).toFixed(2) + '%'; });
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      nums.forEach(n => { n.textContent = minus(Math.round(+n.dataset.to * e)) + '%'; });
      if (!done || p < 1) requestAnimationFrame(f); else root.classList.add('pt-live');   // pt-live switches on the CSS width transition for metric changes
    };
    nums.forEach(n => { n.textContent = '0%'; }); requestAnimationFrame(f);
  };
  cells.forEach(td => { td.querySelector('.cb span').style.width = '0%'; });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) enter(); }), {threshold: 0.25}).observe(root); else enter();

  root.querySelectorAll('.seg2 button').forEach(b => b.addEventListener('click', () => {
    b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); m = b.dataset.v; fill(); if (!shown) enter();
  }));

  // hover a cell: method, set, value, and how it compares with TAP3R
  const tip = document.createElement('div'); tip.className = 'ctip'; document.body.append(tip);
  const show = (e, td) => {
    const k = td.dataset.k, j = +td.dataset.j, x = M.find(y => y.k === k), v = V[m].d[k][j], t = V[m].d.tap3r[j];
    const rel = k === 'tap3r' ? `${minus(pct(t, bestPrior(m, j).v))}% vs ${bestPrior(m, j).x.n}` : `${(v / t).toFixed(1)}× TAP3R's error`;
    tip.innerHTML = `<i style="background:${x.c}"></i><b>${x.n}</b> on ${DS[j]}<br>${V[m].name} ${V[m].t[k][j]}${V[m].unit}<br><span style="color:#666">${rel}</span>`;
    tip.classList.add('on'); const r = tip.getBoundingClientRect();
    let px = e.clientX + 14, py = e.clientY - r.height - 10; if (px + r.width > innerWidth - 8) px = e.clientX - r.width - 14; if (py < 8) py = e.clientY + 16;
    tip.style.left = px + 'px'; tip.style.top = py + 'px';
  };
  cells.forEach(td => { td.addEventListener('pointerenter', e => show(e, td)); td.addEventListener('pointermove', e => show(e, td)); td.addEventListener('pointerleave', () => tip.classList.remove('on')); });
});
