// Interactive stream-length chart (layout after a collaborator's project page): pick the dataset and the metric, the curves draw from left
// to right, each method is labelled at its last point, hovering shows every method at that length, and a Numbers table sits below.
// Data: data/length_curves.json, the numbers behind the paper's stream-length figure.
document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('lchart'); if (!root) return;
  const read = root.querySelector('.lc-read'), box = root.querySelector('.lines'), take = root.querySelector('.lc-take'), legend = root.querySelector('.legend'), tbl = root.querySelector('.tbl');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const META = {ate: {name: 'ATE', unit: 'm', ticks: [0.05, 0.1, 0.2, 0.5, 1], lo: 0.04, hi: 1.6, fmt: v => v.toFixed(v < 0.1 ? 3 : 2)},
                are: {name: 'Rotation error', unit: '°', ticks: [2, 5, 10, 30, 60], lo: 1.8, hi: 80, fmt: v => v.toFixed(1)}};
  let D = null, set = 'spp', metric = 'ate', drawn = false, cur = 1e9;   // cur: index of the length under the cursor (starts at the last)
  const ns = 'http://www.w3.org/2000/svg';
  const fmtN = n => n.toLocaleString('en-US');
  const u = (v, m) => m.fmt(v) + (m.unit === '°' ? '°' : ' ' + m.unit);   // 7.4°, 0.23 m
  function draw(animate) {
    const S = D.sets[set], X = S.x, V = S[metric], m = META[metric];
    const w = Math.max(300, box.clientWidth), narrow = w < 600, h = narrow ? 300 : 360, L = narrow ? 38 : 52, R = narrow ? 70 : 128, T = 12, B = 46;
    const px = x => L + (x - X[0]) / (X[X.length - 1] - X[0]) * (w - L - R);
    const py = v => T + (1 - (Math.log10(v) - Math.log10(m.lo)) / (Math.log10(m.hi) - Math.log10(m.lo))) * (h - T - B);
    const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${m.name} against stream length on ${S.name}`);
    const add = (tag, a, p = svg) => { const n = document.createElementNS(ns, tag); for (const k in a) n.setAttribute(k, a[k]); p.append(n); return n; };
    m.ticks.forEach(v => { add('line', {x1: L, x2: w - R, y1: py(v), y2: py(v), class: 'gl2'}); add('text', {x: L - 8, y: py(v) + 4, class: 'ax', 'text-anchor': 'end'}).textContent = v; });
    X.forEach((x, i) => { if (!narrow || i % 2 === (X.length % 2 ? 0 : 1) || i === X.length - 1) add('text', {x: px(x), y: h - B + 18, class: 'ax', 'text-anchor': 'middle'}).textContent = fmtN(x); });
    add('text', {x: (L + w - R) / 2, y: h - 6, class: 'ax', 'text-anchor': 'middle'}).textContent = 'Frames';
    add('text', {x: 12, y: T + (h - T - B) / 2, class: 'ax', 'text-anchor': 'middle', transform: `rotate(-90 12 ${T + (h - T - B) / 2})`}).textContent = `${m.name} (${m.unit}), log scale`;
    const id = 'lc' + Math.random().toString(36).slice(2, 7);
    const cr = add('rect', {x: 0, y: 0, width: animate && !reduce ? 0 : w, height: h}, add('clipPath', {id}, add('defs', {})));
    const g = add('g', {'clip-path': `url(#${id})`}), ends = [];
    D.methods.forEach(M => {
      const pts = V[M.k].map((v, i) => [px(X[i]), py(v)]), ours = M.k === 'tap3r';
      add('path', {d: 'M' + pts.map(p => p.join(',')).join('L'), fill: 'none', stroke: M.color, 'stroke-width': ours ? 3 : 2, 'stroke-linejoin': 'round'}, g);
      pts.forEach(([x, y]) => add('circle', {cx: x, cy: y, r: ours ? 4.5 : 3.5, fill: M.color, stroke: '#fff', 'stroke-width': 1.5}, g));
      ends.push([M, pts[pts.length - 1][1], V[M.k][V[M.k].length - 1]]);
    });
    ends.sort((a, b) => a[1] - b[1]);
    for (let i = 1; i < ends.length; i++) if (ends[i][1] - ends[i - 1][1] < 15) ends[i][1] = ends[i - 1][1] + 15;
    ends.forEach(([M, y, v]) => { const t = add('text', {x: w - R + 10, y: y + 4, class: 'endlab' + (M.k === 'tap3r' ? ' ours' : ''), fill: M.color}); t.textContent = narrow ? m.fmt(v) : `${M.name} ${m.fmt(v)}`; });
    // cursor: a vertical line and one dot per method at the chosen length; mouse, finger or pen dragged across the chart moves it
    // (touch-action pan-y: a vertical swipe still scrolls the page, a sideways drag moves the cursor)
    const cross = add('line', {x1: 0, x2: 0, y1: T, y2: h - B, class: 'cross on'}, g);
    const dots = D.methods.map(M => add('circle', {r: M.k === 'tap3r' ? 7 : 5.5, fill: M.color, stroke: '#fff', 'stroke-width': 2, class: 'cdot'}, g));
    const hit = add('rect', {x: L - 10, y: 0, width: w - L - R + 20, height: h, fill: 'transparent', class: 'hit'});
    const setIdx = i => {
      cur = i; cross.setAttribute('x1', px(X[i])); cross.setAttribute('x2', px(X[i]));
      D.methods.forEach((M, k) => { dots[k].setAttribute('cx', px(X[i])); dots[k].setAttribute('cy', py(V[M.k][i])); });
      const rows = D.methods.map(M => [M, V[M.k][i]]).sort((a, b) => a[1] - b[1]);
      read.innerHTML = `<b>${fmtN(X[i])} frames</b>` + rows.map(([M, v]) => `<span class="${M.k === 'tap3r' ? 'ours' : ''}"><i style="background:${M.color}"></i>${M.name} ${u(v, m)}</span>`).join('');
    };
    const idxAt = cx => { const bx = svg.getBoundingClientRect().left; let i = 0, best = 1e9; X.forEach((x, k) => { const d = Math.abs(px(x) - (cx - bx)); if (d < best) { best = d; i = k; } }); return i; };
    let dragging = false;
    hit.addEventListener('pointerdown', e => { dragging = true; setIdx(idxAt(e.clientX)); });
    hit.addEventListener('pointermove', e => { if (dragging || e.pointerType === 'mouse') { const i = idxAt(e.clientX); if (i !== cur) setIdx(i); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => hit.addEventListener(t, () => { dragging = false; }));
    setIdx(Math.min(cur, X.length - 1));
    box.innerHTML = ''; box.append(svg);
    if (animate && !reduce) { const t0 = performance.now(); const f = t => { const p = Math.min((t - t0) / 1300, 1); cr.setAttribute('width', w * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
    // takeaway at the longest length, from the numbers
    const n = X.length - 1, ours = V.tap3r[n], others = D.methods.filter(M => M.k !== 'tap3r').map(M => [M, V[M.k][n]]).sort((a, b) => a[1] - b[1]);
    take.innerHTML = `At ${fmtN(X[n])} frames TAP3R reaches <b>${u(ours, m)}</b>. ${others[0][0].name} comes second with ${u(others[0][1], m)}, and CUT3R reaches ${u(V.cut3r[n], m)}.`;
    tbl.innerHTML = `<table><thead><tr><th>Frames</th>${D.methods.map(M => `<th>${M.name}</th>`).join('')}</tr></thead><tbody>` +
      X.map((x, i) => `<tr><td>${fmtN(x)}</td>${D.methods.map(M => `<td${M.k === 'tap3r' ? ' class="ours"' : ''}>${m.fmt(V[M.k][i])}</td>`).join('')}</tr>`).join('') + '</tbody></table>';
  }
  legend.innerHTML = '';
  fetch('static/data/length_curves.json?v=20261203a').then(r => r.json()).then(d => {
    D = d; legend.innerHTML = D.methods.map(M => `<span><i style="background:${M.color}"></i>${M.name}</span>`).join('');
    const go = () => { if (!drawn) { drawn = true; draw(true); } };
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) go(); }), {threshold: 0.3}).observe(root); else go();
  });
  root.querySelectorAll('.seg2').forEach(grp => grp.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    grp.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    if (grp.dataset.g === 'set') { set = b.dataset.v; cur = 1e9; } else metric = b.dataset.v;
    if (D) { drawn = true; draw(true); }
  })));
  window.addEventListener('resize', () => { if (drawn && D) draw(false); });
});
