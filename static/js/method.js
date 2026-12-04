// Method figure with numbered pins (layout as on the SynOphsis page): pin i, its boxes on the figure and card i light up together on
// hover, focus or tap; while the figure is on screen and nobody has touched it, the four parts light up in turn.
// Boxes are [left, top, width, height] as fractions of method_overview.jpg (2000 x 705).
document.addEventListener('DOMContentLoaded', () => {
  const fig = document.getElementById('mfig'); if (!fig) return;
  const cards = Array.from(document.querySelectorAll('.novel .nv'));
  const M = [
    {t: 'Frozen CUT3R', pin: [0.042, 0.37], box: [[0.054, 0.395, 0.055, 0.158], [0.279, 0.445, 0.049, 0.18]]},
    {t: 'Temporal annealing schedule', pin: [0.399, 0.17], box: [[0.273, 0.165, 0.126, 0.22]]},
    {t: 'Discrepancy-based write rate', pin: [0.399, 0.66], box: [[0.273, 0.655, 0.126, 0.205]]},
    {t: 'Rotation gate', pin: [0.578, 0.545], box: [[0.594, 0.578, 0.072, 0.112], [0.673, 0.468, 0.068, 0.094], [0.673, 0.684, 0.068, 0.092]]},
  ];
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const boxes = Array.from({length: Math.max(...M.map(m => m.box.length))}, () => mk('div', 'hl'));
  fig.append(...boxes);
  const pins = M.map((m, i) => {
    const p = mk('button', 'pin', String(i + 1)); p.type = 'button'; p.setAttribute('aria-label', m.t);
    p.style.left = m.pin[0] * 100 + '%'; p.style.top = m.pin[1] * 100 + '%'; fig.append(p); return p;
  });
  cards.forEach((c, i) => { const n = mk('span', 'nb', String(i + 1)); c.querySelector('h4').prepend(n); c.tabIndex = 0; });
  let cur = -1, touched = false, timer = null;
  const set = i => {
    cur = i;
    pins.forEach((p, k) => p.classList.toggle('on', k === i)); cards.forEach((c, k) => c.classList.toggle('on', k === i));
    boxes.forEach((b, k) => {
      const r = i >= 0 ? M[i].box[k] : null; if (!r) { b.classList.remove('on'); return; }
      Object.assign(b.style, {left: r[0] * 100 + '%', top: r[1] * 100 + '%', width: r[2] * 100 + '%', height: r[3] * 100 + '%'}); b.classList.add('on');
    });
  };
  const stop = () => { if (timer) clearInterval(timer); timer = null; };
  const take = i => { touched = true; stop(); set(i); };
  pins.forEach((p, i) => { p.addEventListener('mouseenter', () => take(i)); p.addEventListener('focus', () => take(i)); p.addEventListener('click', e => { e.stopPropagation(); take(i); }); });
  cards.forEach((c, i) => { c.addEventListener('mouseenter', () => take(i)); c.addEventListener('focus', () => take(i)); c.addEventListener('click', () => take(i)); });
  document.querySelector('.novel').addEventListener('mouseleave', () => { if (touched) set(-1); });
  fig.addEventListener('mouseleave', () => { if (touched) set(-1); });
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !touched && !timer) { set((cur + 1) % M.length); timer = setInterval(() => set((cur + 1) % M.length), 2600); }
      if (!e.isIntersecting) stop();
    }), {threshold: 0.4}).observe(fig);
  }
});
