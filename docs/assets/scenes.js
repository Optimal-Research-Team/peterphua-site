/*
 * The two small scenes on peterphua.ca, printed by the same press as the film (Film.printer in film.js):
 *   nerve: beside the research papers, axons regrow across a repaired gap (scroll grows them, a tap cuts and regrows)
 *   close: the end of the page fills with ember
 * Painted in the film's false colour: red = ember halftone, green = ink, faint green = ink halftone, blue = solid ember.
 */
(() => {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
  const soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const T = v => `rgb(${Math.round(255 * clamp(v))},0,0)`, G = v => `rgb(0,${Math.round(108 * clamp(v))},0)`, I = '#0f0', E = '#00f';

  /* one loop per scene: sized to its box, runs only while it is on screen, at most `fps` a second when nothing moves */
  function stage(box, canvas, cap, draw) {
    const view = canvas.parentNode;
    const print = Film.printer(canvas); if (!print) return null;
    const src = document.createElement('canvas'), x = src.getContext('2d', { alpha: false }), S = { W: 0, H: 0, px: 1, t: 0, ptr: { x: 0, y: 0, v: 0, on: false }, busy: true };
    let raf = 0, last = 0, live = false, hold = 0;
    const size = () => { S.W = view.clientWidth || 1; S.H = view.clientHeight || 1; S.px = Math.min(devicePixelRatio || 1, 2, Math.sqrt(cap / Math.max(1, S.W * S.H))); src.width = canvas.width = Math.round(S.W * S.px); src.height = canvas.height = Math.round(S.H * S.px); hold = 9; };
    const loop = now => {
      raf = live ? requestAnimationFrame(loop) : 0; const dt = Math.min(.1, (now - (last || now)) / 1000); last = now; S.t += dt; hold += dt;
      const was = S.ptr.v; S.ptr.v += ((S.ptr.on ? 1 : 0) - S.ptr.v) * (1 - Math.exp(-dt * 7)); if (!S.busy && Math.abs(was - S.ptr.v) < .002 && hold < .032) return;
      const d = hold; hold = 0; x.setTransform(S.px, 0, 0, S.px, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, S.W, S.H); x.lineCap = x.lineJoin = 'round';
      draw(x, S, Math.min(d, .1)); print(src, S.px);
    };
    const wake = v => { live = v; if (v && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
    box.classList.add('ready'); size(); new ResizeObserver(size).observe(view);
    new IntersectionObserver(es => wake(es[0].isIntersecting && !document.hidden), { rootMargin: '60px 0px' }).observe(view);
    document.addEventListener('visibilitychange', () => { const r = box.getBoundingClientRect(); wake(!document.hidden && r.bottom > 0 && r.top < innerHeight); });
    canvas.addEventListener('webglcontextlost', () => { wake(false); box.classList.remove('ready'); });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      box.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); S.ptr.x = e.clientX - r.left; S.ptr.y = e.clientY - r.top; S.ptr.on = true; hold = 9; }, { passive: true });
      box.addEventListener('pointerleave', () => { S.ptr.on = false; });
    }
    return S;
  }

  /* ---------- a nerve, regrowing ---------- */
  function nerve(box) {
    const canvas = box.querySelector('canvas'); let g = 0, manual = false, cut = 1;
    const seen = () => { const r = canvas.getBoundingClientRect(); return clamp((innerHeight * .86 - r.top) / (innerHeight * .5)); };
    const S = stage(box, canvas, 1.6e6, (x, S, dt) => {
      const { W, H, t, ptr } = S, small = W < 560, mid = H / 2, R = H * (small ? .27 : .29), xa = W * (small ? .27 : .3), xb = W * (small ? .73 : .7), n = small ? 13 : 19;
      /* scrolling grows it and it never shrinks back; after a tap it regrows on its own clock */
      const goal = manual ? 1 : seen(), was = g; if (manual) g = Math.min(1, g + dt / 5.2); else g = Math.max(g, g + (goal - g) * (1 - Math.exp(-dt * 4)));
      cut = Math.min(1, cut + dt / .5); S.busy = Math.abs(g - was) > .0004 || cut < 1 || ptr.v > .02;
      const sway = X => Math.sin(X / W * 5.2 + .6) * H * .035, stroke = (lw, c) => { x.lineWidth = lw; x.strokeStyle = c; x.globalCompositeOperation = 'lighter'; x.stroke(); x.globalCompositeOperation = 'source-over'; };
      const open = (1 - soft(cut)) * 10;

      /* the gel that bridges the gap, and its microspheres giving off growth factor */
      x.beginPath(); x.roundRect(xa - 16, mid - R - 13 + sway(W / 2) * .4, xb - xa + 32, 2 * R + 26, 16); x.fillStyle = T(.07); x.fill(); stroke(1.8, I);
      x.save(); x.clip();
      const beads = small ? 16 : 30;
      for (let i = 0; i < beads; i++) {
        const u = (i + .5) / beads, X = lerp(xa + 14, xb - 14, u) + (rnd(i) - .5) * 26, Y = mid + (rnd(i + 50) - .5) * 1.72 * R, r = 3.4 + rnd(i + 9) * 3.4, near = clamp((g * 1.25 - u * .8) * 2), w = r * (2.1 + .9 * near + Math.sin(t * 1.3 + i * 2) * .3);
        const h = x.createRadialGradient(X, Y, r, X, Y, w * 1.5); h.addColorStop(0, `rgba(255,0,0,${.16 + .26 * near * (1 - .7 * soft((g - .8) / .2))})`); h.addColorStop(1, 'rgba(255,0,0,0)'); x.globalCompositeOperation = 'lighter'; x.fillStyle = h; x.fillRect(X - w * 1.5, Y - w * 1.5, w * 3, w * 3); x.globalCompositeOperation = 'source-over';
        x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fillStyle = '#000'; x.fill(); stroke(1.6, I);
      }
      x.restore();

      /* the two ends of the nerve */
      const end = (from, to, flare) => {
        const s = to > from ? 1 : -1, pts = 26, edge = k => { x.beginPath(); for (let i = 0; i <= pts; i++) { const X = lerp(from, to, i / pts), Y = mid + sway(X) + k * (R + flare * 7 * Math.pow(i / pts, 9) + 2); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } };
        x.beginPath(); for (let i = 0; i <= pts; i++) { const X = lerp(from, to, i / pts); x.lineTo(X, mid + sway(X) - R); } for (let i = 0; i <= 7; i++) x.lineTo(to + s * (rnd(i + (s > 0 ? 3 : 23)) * 9 - 2), mid + sway(to) + lerp(-R, R, i / 7)); for (let i = pts; i >= 0; i--) { const X = lerp(from, to, i / pts); x.lineTo(X, mid + sway(X) + R); } x.closePath();
        x.fillStyle = '#000'; x.fill(); x.fillStyle = s > 0 ? T(.2) : T(.05 + .15 * soft((g - .72) / .28)); x.fill();
        edge(-1); stroke(3, I); edge(1); stroke(3, I);
      };
      end(-20, xa - open, 1); end(W + 20, xb + open, 1);

      /* the axons: whole on the near side, broken beads on the far side until a new one arrives */
      const lane = (i, k) => (k - (n - 1) / 2) / ((n - 1) / 2) * R * .86, pull = (X, Y) => { if (ptr.v < .01) return Y; const inGap = soft((X - xa) / 50) * soft((xb - X) / 50), f = Math.exp(-Math.pow((X - ptr.x) / (W * .1), 2)) * ptr.v * .62 * inGap; return Y + (clamp(ptr.y, mid - R * .9, mid + R * .9) - Y) * f; };
      const yAt = (i, X) => {
        const a = lane(i, i), b = lane(i, i % 3 === 0 && i + 2 < n ? i + 2 : i % 3 === 2 ? i - 2 : i), u = clamp((X - xa) / (xb - xa)), w = Math.sin(Math.PI * u);
        return pull(X, mid + sway(X) + lerp(a, b, soft(u)) + w * (Math.sin(u * (5 + 5 * rnd(i + 5)) + rnd(i) * TAU) * R * .26 + Math.sin(u * 19 + i * 3) * R * .05));
      };
      const step = small ? 6 : 8, tips = [];
      for (let i = 0; i < n; i++) {
        const base = xa - open - 3 - rnd(i + 70) * 8, slow = rnd(i + 31) * .34, k = clamp((g - slow * .7) / (1 - slow * .7 - .02)), tip = lerp(base, W + 30, soft(k) * .35 + k * .65);
        x.beginPath(); for (let X = -20; X < base; X += step) x.lineTo(X, yAt(i, X)); x.lineTo(base, yAt(i, base)); stroke(1.9, I);
        x.setLineDash([.1, 7]); x.beginPath(); for (let X = Math.max(xb + open + 6 + rnd(i) * 8, tip + 12); X < W + 20; X += step) x.lineTo(X, yAt(i, X)); stroke(2.6, I); x.setLineDash([]);
        if (k > 0) { x.beginPath(); x.moveTo(base, yAt(i, base)); for (let X = base + step; X < tip; X += step) x.lineTo(X, yAt(i, X)); x.lineTo(tip, yAt(i, tip)); stroke(small ? 2 : 2.4, E); if (tip < W + 10) tips.push([tip, yAt(i, tip), i, yAt(i, tip) - yAt(i, tip - 6)]); }
        else tips.push([base, yAt(i, base), i, 0]);
      }
      /* growth cones feel their way forward */
      for (const [X, Y, i, dy] of tips) {
        const a = Math.atan2(dy, 6); x.beginPath(); for (let f = -2; f <= 2; f++) { const q = a + f * .5 + Math.sin(t * 3.1 + i * 2 + f) * .16, l = 8 + 4 * Math.sin(t * 2.3 + i + f * 1.7); x.moveTo(X, Y); x.lineTo(X + Math.cos(q) * l, Y + Math.sin(q) * l); } stroke(1.5, E);
        x.beginPath(); x.arc(X, Y, 3.4, 0, TAU); x.fillStyle = E; x.fill();
      }
      /* once it is through, signals run the whole length again */
      const run = soft((g - .93) / .07); if (run > 0) for (let i = 0; i < n; i += 2) { const X = (t * (150 + 60 * rnd(i + 2)) + rnd(i + 11) * (W + 260)) % (W + 260) - 40; if (X > W + 6) continue; x.beginPath(); x.arc(X, yAt(i, X), 4.6 * run, 0, TAU); x.fillStyle = '#000'; x.fill(); x.fillStyle = I; x.fill(); }
      canvas.parentNode.toggleAttribute('data-done', g > .985);
    });
    if (!S) return false;
    box.addEventListener('click', () => { manual = true; g = 0; cut = 0; });
    return true;
  }

  /* ---------- the end of the page fills with ember ---------- */
  function close(box) {
    const canvas = box.querySelector('canvas'); let k = 0;
    return !!stage(box, canvas, 1.5e6, (x, S, dt) => {
      const { W, H, t, ptr } = S, r = box.getBoundingClientRect(), goal = clamp((innerHeight - r.top) / Math.min(r.height, innerHeight)), was = k; k += (goal - k) * (1 - Math.exp(-dt * 7)); S.busy = Math.abs(k - was) > .0005 || ptr.v > .02;
      const deep = Math.min(Math.max(150, H * .3), 300), edge = lerp(H + 20, deep + 12, soft(k)), top = edge - deep, g = x.createLinearGradient(0, top, 0, edge);
      for (let i = 0; i <= 5; i++) g.addColorStop(i / 5, T(Math.pow(i / 5, 1.5) * 1.02)); x.fillStyle = g; x.fillRect(0, top, W, deep + 1); x.fillStyle = T(1); x.fillRect(0, edge, W, H);
      /* a slow swell along the edge, and a bigger one under the pointer */
      x.globalCompositeOperation = 'lighter';
      const swell = (X, Y, R, a) => { const q = x.createRadialGradient(X, Y, 0, X, Y, R); q.addColorStop(0, `rgba(255,0,0,${a})`); q.addColorStop(1, 'rgba(255,0,0,0)'); x.fillStyle = q; x.fillRect(X - R, Y - R, 2 * R, 2 * R); };
      for (let i = 0; i < 5; i++) swell(W * ((i + .5) / 5 + .12 * Math.sin(t * .23 + i * 2.1)), edge - deep * (.2 + .14 * Math.sin(t * .31 + i * 1.3)), Math.min(deep * .72, Math.max(110, W * .15)), .34);
      if (ptr.v > .01) swell(ptr.x, ptr.y, 190, .55 * ptr.v);
      x.globalCompositeOperation = 'source-over';
    });
  }
  window.Scenes = { nerve, close };
})();
