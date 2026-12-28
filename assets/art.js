// Card artwork. Each scene answers one question for every grid point: how big is the dot here, and which colour?
// Add a canvas with data-art="helix" (or cells, capsule) to any page to use one.
{
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
let C = 0; // colour index chosen by the last scene call

const scenes = {
  // DNA: two strands around an axis. A few rungs are coral: the variants.
  helix: { step: 8, colors: ['#e6f6ef', '#ff8468', '#5fa8a6'], f(x, y, t, w, h) {
    const wide = w > 760, cx = wide ? w * .76 : w * .5, cy = wide ? h * .5 : h * .2;
    const a = wide ? -1.02 : -.12, A = wide ? 92 : 48, R = wide ? 19 : 12, k = wide ? .0155 : .022;
    const dx = x - cx, dy = y - cy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(v) > A + R || (!wide && y > h * .4)) return 0;
    const p = u * k + t * .45; let best = 0; C = 0;
    for (const q of [p, p + Math.PI]) {
      const slope = A * k * Math.cos(q), d = Math.abs(v - A * Math.sin(q)) / Math.hypot(1, slope), z = Math.cos(q);
      if (d < R) best = Math.max(best, (1 - (d / R) ** 2) * (.62 + .38 * z));
    }
    if (best > .12) return best;
    const gap = 32, n = Math.round(u / gap), reach = Math.abs(A * Math.sin(n * gap * k + t * .45));
    if (Math.abs(u - n * gap) < 5 && Math.abs(v) < reach) { C = [2, -3, 6].includes(n) ? 1 : 2; return C === 1 ? .95 : .5; }
    return 0;
  }},
  // T cells maturing: each cell in the line is larger and carries more receptors.
  cells: { step: 7, colors: ['#062028', '#5b2fd0'], f(x, y, t, w, h) {
    const s = Math.min(w / 640, 1.05), H = h * .31;
    for (let i = 0; i < 4; i++) {
      const r = (34 + i * 13) * s, cx = w * [.1, .29, .53, .81][i], cy = H + Math.sin(t * .7 + i * 1.4) * 9 + [26, -14, 18, -8][i];
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d > r * 1.5) continue;
      if (d < r) {
        const nz = Math.sqrt(1 - (d / r) ** 2), l = clamp((-dx / r) * .5 + (-dy / r) * .55 + nz * .65);
        C = Math.hypot(dx + r * .12, dy + r * .05) < r * .5 ? 1 : 0;
        return C ? .55 + .45 * (1 - l) : .22 + .75 * (1 - l);
      }
      const n = [0, 7, 11, 15][i]; C = 1;
      if (n && Math.cos(n * Math.atan2(dy, dx) + t * .5) > .55 && d < r * 1.3) return .7;
      return 0;
    }
    return 0;
  }},
  // A mass spectrum: peaks rise from a baseline, one marked in coral.
  spectrum: { step: 7, colors: ['#06303a', '#ff8468'], f(x, y, t, w, h) {
    const wide = w > 760, x0 = wide ? w * .52 : w * .08, x1 = wide ? w * .95 : w * .92, base = wide ? h * .78 : h * .3, top = wide ? h * .16 : h * .08;
    if (x < x0 || x > x1 || y > base + 4) return 0;
    if (y > base - 3) { C = 0; return .45; }
    const P = [[.06,.22],[.13,.4],[.21,.18],[.29,.62],[.37,.3],[.46,.95],[.55,.5],[.63,.26],[.72,.74],[.8,.35],[.88,.2],[.95,.48]];
    const u = (x - x0) / (x1 - x0);
    for (let i = 0; i < P.length; i++) {
      const [p, a] = P[i]; if (Math.abs(u - p) * (x1 - x0) > 4.5) continue;
      const hh = a * (.82 + .18 * Math.sin(t * .9 + i * 1.7)) * (base - top);
      if (y > base - hh) { C = i === 5 ? 1 : 0; return .9; }
    }
    return 0;
  }},
  // A two-part capsule, slowly rocking.
  capsule: { step: 7, colors: ['#062028', '#fff1ea'], f(x, y, t, w, h) {
    const s = Math.min(w, 480) / 480, a = -.55 + Math.sin(t * .5) * .22, dx = x - w / 2, dy = y - h * .3;
    const u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a), L = 92 * s, R = 66 * s;
    const q = Math.max(Math.abs(u) - L, 0), d = Math.hypot(q, v); if (d > R) return 0;
    if (Math.abs(u) < 4) return 0;
    const nz = Math.sqrt(1 - (d / R) ** 2), l = clamp(-v / R * .6 + nz * .6);
    C = u < 0 ? 0 : 1; return C ? .35 + .65 * l : .3 + .7 * (1 - l);
  }}
};

for (const cv of document.querySelectorAll('canvas[data-art]')) {
  const sc = scenes[cv.dataset.art], g = cv.getContext('2d'); let w, h, on = true, last = 0;
  const draw = t => {
    g.clearRect(0, 0, w, h); const s = sc.step, paths = sc.colors.map(() => new Path2D());
    for (let y = s / 2, j = 0; y < h; y += s, j++) for (let x = s / 2 + (j % 2 ? s / 2 : 0); x < w; x += s) {
      const v = sc.f(x, y, t, w, h); if (v > .08) { const r = v * s * .56; paths[C].moveTo(x + r, y); paths[C].arc(x, y, r, 0, 7); }
    }
    paths.forEach((p, i) => { g.fillStyle = sc.colors[i]; g.fill(p); });
  };
  const size = () => { const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); w = b.width; h = b.height; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); draw(last || 2); };
  const ro = new ResizeObserver(size); ro.observe(cv); size();
  const io = new IntersectionObserver(e => { on = e[0].isIntersecting; }); io.observe(cv);
  if (!still) { let prev = 0; const loop = ms => { if (on && ms - prev > 40) { prev = ms; last = ms / 1000 + 2; draw(last); } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
}
