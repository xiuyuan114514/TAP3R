// Write-rate visualization: per-frame mean write rate of CUT3R (1), TTT3R (mean gate) and TAP3R's slow state, log scale, with the
// frames whose slow pose the fusion gate rejects; a cursor follows the input video (data/rates_<scene>.json, video_frames maps
// video frame -> input frame).
document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('rate-chart');
  const readout = document.getElementById('rate-readout');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height, M = {l: 112, r: 24, t: 24, b: 96};
  // method colours from the page's CSS variables, read at draw time with fixed fallbacks: Safari (iPad / iPhone) can run this before the
  // stylesheet applies, and an empty strokeStyle silently keeps the previous colour (the grey grid), so the curves came out grey
  const FALLBACK = {cut3r: '#7C8088', ttt3r: '#0072B2', tap3r: '#009E73', reject: '#E11E1E'};
  const C = {};
  const readColors = () => {
    const css = getComputedStyle(document.documentElement);
    for (const k in FALLBACK) C[k] = css.getPropertyValue('--c-' + k).trim() || FALLBACK[k];
  };
  readColors();
  const LO = Math.log10(0.005), HI = Math.log10(1.6);
  let D = null, base = null, video = null, closed = null;
  const x = t => M.l + t / Math.max(D.n - 1, 1) * (W - M.l - M.r);
  const y = r => M.t + (1 - (Math.log10(r) - LO) / (HI - LO)) * (H - M.t - M.b);

  const drawBase = () => {
    readColors();
    base = document.createElement('canvas'); base.width = W; base.height = H; const g = base.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.font = '22px "Noto Sans", sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
    [0.01, 0.03, 0.1, 0.3, 1].forEach(v => {
      g.strokeStyle = '#eee'; g.lineWidth = 1; g.beginPath(); g.moveTo(M.l, y(v)); g.lineTo(W - M.r, y(v)); g.stroke();
      g.fillStyle = '#666'; g.fillText(v, M.l - 10, y(v));
    });
    g.textAlign = 'center'; g.textBaseline = 'top';
    const step = D.n > 3000 ? 1000 : D.n > 1500 ? 500 : 200;
    for (let t = 0; t < D.n; t += step) { g.fillStyle = '#666'; g.fillText(t, x(t), H - M.b + 8); }
    g.fillStyle = '#333'; g.fillText('frame', (M.l + W - M.r) / 2, H - M.b + 36);
    g.save(); g.translate(26, (M.t + H - M.b) / 2); g.rotate(-Math.PI / 2); g.fillText('mean write rate', 0, 0); g.restore();
    // gate strip
    const sy = H - 30, sh = 18;
    g.fillStyle = '#eef5f1'; g.fillRect(M.l, sy, W - M.l - M.r, sh);
    g.strokeStyle = C.reject; g.lineWidth = 1.5;
    D.gate_closed.forEach(t => { g.beginPath(); g.moveTo(x(t), sy); g.lineTo(x(t), sy + sh); g.stroke(); });
    g.font = '18px "Noto Sans", sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#666'; g.fillText('fusion', M.l - 10, sy + sh / 2);
    // curves
    const line = (arr, color, width) => {
      g.strokeStyle = color; g.lineWidth = width; g.beginPath();
      arr.forEach((r, t) => { const X = x(t), Y = y(Math.max(r, 0.0051)); if (t === 0) g.moveTo(X, Y); else g.lineTo(X, Y); }); g.stroke();
    };
    g.strokeStyle = C.cut3r; g.lineWidth = 4; g.beginPath(); g.moveTo(x(0), y(1)); g.lineTo(x(D.n - 1), y(1)); g.stroke();
    line(D.rate_ttt3r_mean, C.ttt3r, 1.6);
    line(D.rate_tap3r_slow, C.tap3r, 4);
  };

  const frameOf = () => {
    if (!video || !D) return 0;
    const k = Math.min(Math.floor(video.currentTime * D.fps), D.video_frames.length - 1);
    return D.video_frames[Math.max(k, 0)];
  };
  const draw = () => {
    if (D && base) {
      const t = frameOf();
      ctx.drawImage(base, 0, 0);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x(t), M.t); ctx.lineTo(x(t), H - 12); ctx.stroke();
      [[1, C.cut3r], [D.rate_ttt3r_mean[t], C.ttt3r], [D.rate_tap3r_slow[t], C.tap3r]].forEach(([r, c]) => {
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x(t), y(Math.max(r, 0.0051)), 8, 0, 2 * Math.PI); ctx.fill();
      });
      const isClosed = closed.has(t);
      readout.innerHTML = `frame ${t} &middot; CUT3R 1.00 &middot; TTT3R ${D.rate_ttt3r_mean[t].toFixed(3)} &middot; TAP3R slow ${D.rate_tap3r_slow[t].toFixed(3)} &middot; ` +
        (isClosed ? '<span class="closed">slow pose rejected</span>' : 'slow pose accepted');
    }
    requestAnimationFrame(draw);
  };

  const load = async (url, v) => {
    D = await (await fetch(url)).json(); video = v; closed = new Set(D.gate_closed); drawBase();
  };
  document.addEventListener('rates-scene', e => load(e.detail.url, e.detail.video));
  const group = document.querySelector('.scene-tabs[data-rates]');
  const first = group.querySelector('.scene-tab.is-active').dataset.scene;
  load(group.dataset.rates.replace('{scene}', first), document.getElementById(group.dataset.target)).then(() => requestAnimationFrame(draw));
});
