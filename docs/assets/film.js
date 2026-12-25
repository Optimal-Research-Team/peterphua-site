/*
 * "One referral": the scroll film on peterphua.ca.
 * A referral is faxed in, read, chased, booked and put in front of a physician. Ember agents carry it along
 * the line; the people at the end are ink only. The scene is painted in false colour on a 2D canvas
 * (red = ember halftone, green = ink, faint green = ink halftone, blue = solid ember) and printed by a shader.
 *
 * Print shader adapted from Subframe Motion "Riso overprint" (slug riso-overprint).
 * Copyright (c) 2026 Subframe. MIT License.
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
 * to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above
 * copyright notice and this permission notice shall be included in all copies or substantial portions of the
 * Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 * hash/hash4 adapted from "Hash without Sine", Copyright (c) 2014 David Hoskins, MIT License.
 */
(() => {
  'use strict';
  const TAU = Math.PI * 2, PI = Math.PI;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
  const io = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const out = k => 1 - Math.pow(1 - k, 4), lin = k => k;
  const pop = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.1 * Math.pow(k - 1, 3) + 1.1 * Math.pow(k - 1, 2);
  const at = (p, a, b, e = io) => e(clamp((p - a) / (b - a)));
  /* keyframes: [[beat, value, ease into it]] */
  const tr = (p, ks) => {
    if (p <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (p < ks[i][0]) { const a = ks[i - 1], b = ks[i]; return lerp(a[1], b[1], (b[2] || io)((p - a[0]) / (b[0] - a[0]))); }
    return ks[ks.length - 1][1];
  };
  const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  /* ---------- the beats ---------- */
  const END = 12, LAST = 10.42, LEAD = .15;             // the page plays 0 to LAST; the ember close (to END) is only in the videos. LEAD: starts this many screens before it pins
  const CAPS = [[-1, 1.75], [1.95, 3.5], [3.85, 5.65], [6, 7.68], [8.02, 9.5], [9.72, 10.5], [10.95, 99]];
  const STOPS = [.95, 2.95, 5.5, 7.3, 9.2, 10.3];       // where the progress buttons land

  /* ---------- the world: five stations on one line ---------- */
  const SP = 1500, LINE = -300, DROP = 50;
  const railY = x => { const u = ((x % SP) + SP) % SP, k = (u - 480) / 540; return k <= 0 || k >= 1 ? LINE : LINE + 118 * Math.sin(TAU * k) * Math.sin(PI * k); };
  const FIELDS = [['Reason', 'Knee pain, 3 months'], ['Urgency', 'Routine'], ['Medications', 'Two listed'], ['X-ray', 'Not attached']];

  /* false-colour inks */
  const I = '#0f0', E = '#00f', P = '#000';
  const T = v => `rgb(${Math.round(255 * clamp(v))},0,0)`, G = v => `rgb(0,${Math.round(108 * clamp(v))},0)`;
  const DISPLAY = '"Newsreader Display", Georgia, serif', SANS = 'Inter, system-ui, sans-serif';

  function painter(x) {
    const st = { N: false, z: 1 };
    const box = (l, t, w, h, r = 0) => { x.beginPath(); x.roundRect(l, t, w, h, r); };
    const disc = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, Math.max(0, r), 0, TAU); };
    const fill = c => { x.fillStyle = c; x.fill(); };
    let thin = 0;                                                  // the finest line allowed, so nothing breaks into dashes when the view pulls back
    const stroke = (lw, c = I) => { x.lineWidth = Math.max(lw, thin); x.strokeStyle = c; x.globalCompositeOperation = 'lighter'; x.stroke(); x.globalCompositeOperation = 'source-over'; };
    const line = (a, b, c, d, lw = 2.6, col = I) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); stroke(lw, col); };
    const text = (s, X, Y, size, o = {}) => {
      x.font = `${o.w || 500} ${size}px ${o.d ? DISPLAY : SANS}`; x.textAlign = o.a || 'left'; x.textBaseline = 'alphabetic';
      x.letterSpacing = o.d ? `${-.014 * size}px` : '0px';
      x.fillStyle = o.c || I; if (!o.c) x.globalCompositeOperation = 'lighter'; x.fillText(s, X, Y); x.globalCompositeOperation = 'source-over';
    };
    const grad = (x0, y0, x1, y1, a, b, f = T) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, f(a)); g.addColorStop(1, f(b)); return g; };
    const slab = (l, t, w, h, r = 0, off = 8, lw = 2.8) => { if (off) { box(l + off, t + off, w, h, r); fill(E); } box(l, t, w, h, r); fill(P); box(l, t, w, h, r); stroke(lw); };
    const within = (k, fn) => { if (k <= 0) return; fn(); };
    const push = (X, Y, r, s, fn) => { x.save(); x.translate(X, Y); if (r) x.rotate(r); if (s !== 1) x.scale(s, s); fn(); x.restore(); };

    /* a tick in an ember disc */
    const tick = (cx, cy, r, k) => {
      if (k <= 0) return; const s = pop(k);
      disc(cx, cy, r * s); fill(E);
      if (k > .3) { const q = clamp((k - .3) / .7); x.beginPath(); x.moveTo(cx - r * .42, cy + r * .02); x.lineTo(cx - r * .42 + r * .32 * Math.min(1, q * 2.4), cy + r * .02 + r * .32 * Math.min(1, q * 2.4)); if (q > .42) { const m = (q - .42) / .58; x.lineTo(cx - r * .1 + r * .56 * m, cy + r * .34 - r * .7 * m); } x.lineWidth = r * .24; x.strokeStyle = P; x.stroke(); }
    };

    /* ---------- the agent: the blog's cross mark, rolling along the line ---------- */
    const agent = (cx, cy, rot, s = 1, pulse = 0) => push(cx, cy, 0, s, () => {
      if (pulse > 0 && pulse < 1) { disc(0, 0, 34 + 62 * out(pulse)); x.lineWidth = 9 * (1 - pulse); x.strokeStyle = E; x.stroke(); }
      disc(0, 0, 47); fill(P);
      x.save(); x.rotate(rot);
      for (let i = 0; i < 4; i++) { x.rotate(PI / 2); box(-10.5, -44, 21, 32, 10.5); fill(grad(0, -14, 0, -46, 1, .38)); }
      x.restore();
      disc(0, 0, 20); fill(P); disc(0, 0, 14.5); fill(E);
    });
    const wake = (ax, v) => {       // halftone wake along the line, longer with speed
      const n = Math.min(16, Math.abs(v) / 90); if (n < 1) return;
      for (let k = Math.ceil(n); k >= 1; k--) { const X = ax - Math.sign(v) * k * 19; disc(X, railY(X), 24 * (1 - .4 * k / n)); fill(T(.72 * (1 - k / (n + 1)))); }
    };

    /* ---------- props (origin: top centre) ---------- */
    const bars = (l, y, ws, lw = 5, gap = 13) => ws.forEach((w, i) => line(l, y + i * gap, l + w, y + i * gap, lw, G(1)));
    const PAGE = { w: 300, h: 392, row: i => 146 + i * 57 };
    const page = (o = {}) => {
      slab(-150, 0, 300, 392, 3, o.off === undefined ? 8 : o.off);
      box(-150, 58, 300, 11); fill(T(.16)); box(-150, 232, 300, 7); fill(T(.12));       // fax streaks
      text('Referral', -122, 64, 40, { d: 1 });
      text('To: Orthopaedic surgery', -121, 92, 15.5, { w: 450 });
      line(-122, 110, 122, 110, 2);
      FIELDS.forEach(([k], i) => {
        const y = PAGE.row(i), hit = o.hit ? o.hit(i) : 0;
        text(k, -121, y, 15.5, { w: 600 });
        if (i < 3) bars(-121, y + 13, [[214, 132], [96], [226, 178]][i]);
        else { x.setLineDash([7, 7]); line(-121, y + 14, 60, y + 14, 2); x.setLineDash([]); }
        if (hit > 0) { box(-132, y - 21, 264 * out(hit), 50, 6); x.lineWidth = 3.4; x.strokeStyle = E; x.globalCompositeOperation = 'lighter'; x.stroke(); x.globalCompositeOperation = 'source-over'; }
      });
      x.beginPath(); x.moveTo(54, 362); x.bezierCurveTo(66, 330, 74, 384, 82, 352); x.bezierCurveTo(88, 336, 92, 376, 104, 354); x.lineTo(124, 352); stroke(2.2);
    };

    const CARD = { w: 336, head: 66, rh: 62, h: 66 + 62 * 4 + 12 };
    const rowAt = i => CARD.head + i * CARD.rh;       // top of a record row
    const chip = (i, o) => {                          // origin: top centre of the row
      box(-154, 4, 308, 54, 8); fill(P);
      if (o.lift) { box(-154 + 6, 4 + 6, 308, 54, 8); fill(E); box(-154, 4, 308, 54, 8); fill(P); box(-154, 4, 308, 54, 8); stroke(2.4); }
      const miss = i === 3 && !(o.found > .5);
      if (miss && o.ask) { x.setLineDash([9, 8]); x.lineDashOffset = -o.t * 22; box(-154, 4, 308, 54, 8); x.lineWidth = 3.4; x.strokeStyle = E; x.stroke(); x.setLineDash([]); x.lineDashOffset = 0; }
      text(FIELDS[i][0], -140, 26, 14.5, { w: 450 });
      text(i === 3 && !miss ? 'In the chart' : FIELDS[i][1], -140, 48, 19, { w: 600 });
      tick(132, 31, 13, o.tick || 0);
    };
    const record = o => {
      const f = o.frame === undefined ? 1 : o.frame;
      if (f > 0) {
        const reg = at(f, .55, 1, out);
        if (reg > 0) { box(-168 + 9 * reg, 9 * reg, CARD.w, CARD.h, 6); fill(E); }
        box(-168, 0, CARD.w, CARD.h, 6); fill(P);
        const len = 2 * (CARD.w + CARD.h); if (f < 1) x.setLineDash([len * f, len]); box(-168, 0, CARD.w, CARD.h, 6); stroke(2.8); x.setLineDash([]);
        if (f > .6) { text('Referral', -141, 46, 32, { d: 1 }); for (let i = 0; i < 4; i++) line(-140, rowAt(i), 140, rowAt(i), 1.4); }
      }
      for (let i = 0; i < 4; i++) if (o.row(i)) push(0, rowAt(i), 0, 1, () => chip(i, o.row(i)));
    };

    const BRIEF = { w: 264, h: 318 };
    const brief = (sign = 0) => {
      slab(-132, 0, 264, 318, 4, 9);
      text('Knee pain,', -108, 50, 34, { d: 1 }); text('3 months', -108, 84, 34, { d: 1 });
      line(-108, 104, 108, 104, 2);
      ['X-ray in the chart', 'Two medications', 'Routine'].forEach((s, i) => { disc(-101, 128 + i * 28, 5.5); fill(E); text(s, -86, 133.5 + i * 28, 16, { w: 500 }); });
      push(62, 206, 0, .5, () => xray());
      bars(-108, 222, [118, 96, 108], 5, 14);
      if (sign > 0) { x.save(); x.beginPath(); x.rect(-112, 256, 134 * sign, 60); x.clip(); x.beginPath(); x.moveTo(-104, 294); x.bezierCurveTo(-84, 246, -76, 322, -62, 278); x.bezierCurveTo(-52, 256, -46, 312, -28, 284); x.bezierCurveTo(-20, 272, -14, 296, 12, 280); stroke(3.4); x.restore(); }
    };
    const xray = () => {        // a knee: femur over tibia, patella to one side
      box(-72, 0, 144, 190, 6); fill(I);
      const bone = f => { x.beginPath(); f(); fill(P); x.beginPath(); f(); fill(grad(-40, 0, 40, 0, .05, .75)); };
      bone(() => { x.moveTo(-17, 0); x.lineTo(-19, 52); x.bezierCurveTo(-24, 70, -42, 70, -41, 88); x.bezierCurveTo(-40, 104, -8, 104, 0, 93); x.bezierCurveTo(8, 104, 40, 104, 41, 88); x.bezierCurveTo(42, 70, 24, 70, 19, 52); x.lineTo(17, 0); x.closePath(); });
      bone(() => { x.moveTo(-42, 112); x.bezierCurveTo(-20, 104, 20, 104, 42, 112); x.bezierCurveTo(42, 130, 20, 134, 16, 152); x.lineTo(14, 190); x.lineTo(-16, 190); x.lineTo(-18, 152); x.bezierCurveTo(-22, 134, -42, 130, -42, 112); x.closePath(); });
      bone(() => { x.moveTo(34, 138); x.lineTo(44, 134); x.lineTo(42, 190); x.lineTo(32, 190); x.closePath(); });
      disc(4, 66, 15); stroke(2.4, P); x.beginPath(); x.arc(4, 66, 15, 0, TAU); x.lineWidth = 2.6; x.strokeStyle = P; x.stroke();
    };

    /* hang something from the agent by a thread and a clip */
    const hang = (ax, th, drop, s, draw) => { x.save(); x.translate(ax, railY(ax)); x.rotate(th); line(0, 18, 0, drop - 6, 2.4); x.translate(0, drop); if (s !== 1) x.scale(s, s); draw(); box(-26, -11, 52, 19, 4); fill(I); x.restore(); };

    /* ---------- station 1: the fax ---------- */
    const FAXY = 142;
    function fax(p, t) {
      const N = st.N, px = N ? -196 : -372, rise = at(p, -.25, .98, k => k < .92 ? k / .92 * .97 : lerp(.97, 1, out((k - .92) / .08)));
      // the pile that never empties
      const pw = N ? 150 : 236, sheets = Math.floor((N ? 26 : 38) + clamp(p + .4, 0, 1.6) * 7);
      for (let i = 0; i < sheets; i++) { const j = (rnd(i) - .5) * 26, r = (rnd(i + 90) - .5) * .05, y = 308 - i * 9.4; push(px + j, y, r, 1, () => { box(-pw / 2, -7, pw, 9, 1.5); fill(P); if (i % 3 === 1) { box(-pw / 2, -7, pw, 9, 1.5); fill(T(.2 + .5 * rnd(i + 7))); } box(-pw / 2, -7, pw, 9, 1.5); stroke(1.9); }); }
      const fall = (p * 1.9 + 9) % 1, top = 308 - sheets * 9.4;
      if (p < 1.9) push(px + (rnd(Math.floor(p * 1.9 + 9)) - .5) * 40 * (1 - fall), lerp(top - 250, top - 4, fall * fall), (rnd(Math.floor(p * 1.9 + 9) + 3) - .5) * .7 * (1 - fall), 1, () => { box(-pw / 2, -7, pw, 9, 1.5); fill(P); box(-pw / 2, -7, pw, 9, 1.5); stroke(1.9); });
      // paper coming out of the machine
      if (p < 1.16) { x.save(); x.beginPath(); x.rect(-260, -420, 520, FAXY + 420 + 4); x.clip(); push(Math.sin(t * 40) * (rise < 1 && rise > 0 ? .5 : 0), lerp(FAXY + 6, LINE + DROP, rise), 0, 1, () => page({ off: 8 })); x.restore(); }
      // the machine
      const w = N ? 380 : 452, l = -w / 2;
      box(l + 10, FAXY + 10, w, 168, 18); fill(E);
      x.beginPath(); x.moveTo(l + 34, FAXY); x.lineTo(l + w - 34, FAXY); x.quadraticCurveTo(l + w - 12, FAXY, l + w - 8, FAXY + 20); x.lineTo(l + w, FAXY + 146); x.quadraticCurveTo(l + w, FAXY + 168, l + w - 20, FAXY + 168); x.lineTo(l + 20, FAXY + 168); x.quadraticCurveTo(l, FAXY + 168, l, FAXY + 146); x.lineTo(l + 8, FAXY + 20); x.quadraticCurveTo(l + 12, FAXY, l + 34, FAXY); x.closePath();
      fill(P); fill(grad(0, FAXY + 40, 0, FAXY + 168, 0, .5)); stroke(3.2);
      box(-168, FAXY - 6, 336, 13, 6.5); fill(I);
      box(l + 28, FAXY + 30, 74, 118, 20); fill(P); fill(grad(l + 28, 0, l + 102, 0, 0, .55, G)); stroke(3);            // handset
      box(l + 38, FAXY + 62, 54, 54, 8); fill(P); stroke(2.4);
      box(l + 128, FAXY + 38, N ? 98 : 136, 40, 6); fill(P); stroke(2.6);
      text(rise < 1 ? 'Receiving' : '1 new page', l + 128 + (N ? 49 : 68), FAXY + 64, N ? 15 : 18, { a: 'center', w: 600 });
      for (let i = 0; i < 12; i++) { disc(l + (N ? 256 : 298) + (i % 4) * (N ? 27 : 33), FAXY + 47 + Math.floor(i / 4) * 32, 10.5); fill(P); stroke(2.4); }
      disc(l + 142, FAXY + 112, 8); fill(Math.sin(t * 9) > 0 && rise < 1 ? E : P); stroke(2.4);
      line(-SP / 2 + 40, 312, SP / 2 - 200, 312, 3);
    }

    /* ---------- station 2: reading ---------- */
    const S1 = () => st.N ? { page: 0, card: 0, cy: 152 } : { page: -205, card: 212, cy: LINE + DROP };
    const scanRow = i => 2.3 + i * .16;
    function read(p, t, ax) {
      const L = S1(), lift = at(p, 3.12, 3.42);
      const cy = lerp(L.cy, LINE + DROP, lift), frame = at(p, 2.82, 3.2, lin);
      if (p < 3.5) push(L.card, cy, 0, 1, () => record({ frame, row: () => null }));
      // fields leave the page and land in the record
      for (let i = 0; i < 4 && p < 3.5; i++) {
        const k = at(p, scanRow(i) + .04, scanRow(i) + .42); if (k <= 0) continue;
        const x0 = L.page, y0 = LINE + DROP + PAGE.row(i) - 24, x1 = L.card, y1 = cy + rowAt(i), arc = Math.sin(PI * k);
        if (k > .02 && k < .98) for (let g = 5; g > 0; g--) { const kk = clamp(k - g * .035), gx = lerp(x0, x1, kk), gy = lerp(y0, y1, kk) - Math.sin(PI * kk) * 46; box(gx - 140, gy + 10, 280, 42, 8); fill(T(.09 * (6 - g) * arc)); }
        push(lerp(x0, x1, k), lerp(y0, y1, k) - arc * 46, arc * .05, lerp(.86, 1, k), () => chip(i, { lift: k < 1 ? 1 : 0, t }));
      }
    }
    function scanbar(p) {          // drawn above the page
      const k = clamp((p - 2.22) / .72); if (k <= 0 || k >= 1) return;
      const y = LINE + DROP + lerp(30, 372, k), a = Math.sin(PI * k), cx = S1().page, w = 356;
      box(cx - w / 2, y - 64, w, 64); fill(grad(0, y - 64, 0, y, 0, .62 * a));
      box(cx - w / 2, y - 5, w, 10, 5); fill(E);
    }

    /* ---------- station 3: chasing the X-ray ---------- */
    const S2 = () => st.N ? { card: 0, cx: 96, cy: 212, wx: -116, wy: 300 } : { card: -212, cx: 262, cy: 96, wx: 262, wy: -76 };
    function chase(p, t) {
      const L = S2(), on = at(p, 4.62, 4.8) * (1 - at(p, 5.12, 5.25));
      // imaging clinic
      push(L.cx, L.cy, 0, st.N ? .82 : 1, () => {
        box(-140 + 9, 9, 280, 206, 4); fill(E); box(-140, 0, 280, 206, 4); fill(P); fill(grad(0, 60, 0, 206, 0, .42)); stroke(3);
        box(-156, -14, 312, 20, 3); fill(P); stroke(3);
        box(-116, 24, 232, 40, 5); fill(P); stroke(2.4); text('Imaging clinic', 0, 51, 21, { a: 'center', w: 600 });
        for (let i = 0; i < 3; i++) { const lit = on > 0 && Math.floor(t * 3) % 3 === i; box(-116 + i * 48, 86, 36, 46, 3); fill(lit ? E : P); stroke(2.4); }
        box(42, 84, 74, 122, 3); fill(P); stroke(2.8); disc(56, 148, 4); fill(I);
        line(-260, 206, 260, 206, 3);
      });
      // the call, as a voice print
      const n = st.N ? 17 : 29, gap = st.N ? 13 : 14.5;
      if (on > .01) for (let i = 0; i < n; i++) { const e = Math.exp(-Math.pow((i - n / 2 + .5) / (n * .3), 2)), a = Math.abs(Math.sin(i * 1.7 + t * 5.2) * .6 + Math.sin(i * .63 - t * 7.4) * .5), h = 10 + 150 * e * a * on, X = L.wx + (i - (n - 1) / 2) * gap; box(X - 4.2, L.wy - h / 2, 8.4, h, 4.2); fill(i % 2 ? T(.62) : E); }
    }
    const B2 = p => {                  // the second agent's errand: out, wait, back with the film
      const L = S2(), a = [L.card, LINE], roof = [L.cx, L.cy - 34], row = [L.card + 40, LINE + DROP + rowAt(3) - 70];
      const g = at(p, 4.38, 4.8), b = at(p, 5.14, 5.52);
      const q = (u, v, k, lift) => [lerp(u[0], v[0], k), lerp(u[1], v[1], k) - Math.sin(PI * k) * lift];
      return { g, b, pos: b > 0 ? q(roof, row, b, st.N ? 60 : 130) : q(a, roof, g, st.N ? -40 : 60) };
    };
    function errand(p, t) {
      const { g, b, pos } = B2(p); if (g <= 0 || p > 5.66) return;
      const shrink = 1 - at(p, 5.5, 5.64);
      if (b > 0) push(pos[0], pos[1] + 30, Math.sin(PI * b) * -.16, lerp(.96, .5, at(p, 5.4, 5.6)) * shrink || .001, () => { line(0, -20, 0, 6, 2.4); box(-72 + 7, 7, 144, 190, 6); fill(E); xray(); });
      if (shrink > 0) agent(pos[0], pos[1], t * 1.4 + g * 6 - b * 7, .82 * shrink || .001);
    }

    /* ---------- station 4: booking ---------- */
    const S3 = () => st.N ? { card: 0, cx: 0, top: 92, bx: -196, by: -196 } : { card: -262, cx: 158, top: -196, bx: -428, by: -120 };
    const CELL = { w: 80, h: 48, gx: 92, get gy() { return st.N ? 56 : 60; }, get n() { return st.N ? 5 : 6; } }, SLOT = { c: 3, r: 1 };
    const cell = (c, r) => { const L = S3(); return [L.cx + (c - 2) * CELL.gx, L.top + 74 + r * CELL.gy]; };
    function book(p, t) {
      const L = S3(), open = at(p, 6.34, 6.56), full = at(p, 6.94, 7.06, out);
      slab(L.cx - 246, L.top, 492, 74 + CELL.n * CELL.gy + 4, 8, 9, 3);
      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach((d, c) => text(d, cell(c, 0)[0], L.top + 32, 18, { a: 'center', w: 600 }));
      line(L.cx - 246, L.top + 48, L.cx + 246, L.top + 48, 2);
      for (let c = 0; c < 5; c++) for (let r = 0; r < CELL.n; r++) {
        const [X, Y] = cell(c, r), me = c === SLOT.c && r === SLOT.r;
        if (!me) { box(X - 40, Y - 14, CELL.w, CELL.h, 7); fill(grad(X - 40, Y, X + 40, Y, .2 + .62 * rnd(c * 9 + r), .34 + .6 * rnd(c * 5 + r * 3 + 1))); box(X - 40, Y - 14, CELL.w, CELL.h, 7); stroke(2.2); continue; }
        if (open < 1) push(X, Y + 10 + open * 240, open * .9, 1 - .3 * open, () => { box(-40, -24, 80, 48, 7); fill(P); fill(T(.6 * (1 - open))); stroke(2.2); });
        if (open > 0 && full < 1) { x.setLineDash([8, 7]); x.lineDashOffset = -t * 26; box(X - 40, Y - 14, 80, 48, 7); x.lineWidth = 3.6; x.strokeStyle = E; x.stroke(); x.setLineDash([]); x.lineDashOffset = 0; }
        if (full > 0) {
          const ring = clamp((p - 6.98) / .3); if (ring > 0 && ring < 1) { box(X - 40 - 40 * ring, Y - 14 - 40 * ring, 80 + 80 * ring, 48 + 80 * ring, 7 + 30 * ring); x.lineWidth = 9 * (1 - ring); x.strokeStyle = E; x.stroke(); }
          push(X, Y + 10, 0, .7 + .3 * pop(full), () => { box(-40, -24, 80, 48, 7); fill(E); stroke(2.8); text('9:40', 0, 8, 22, { a: 'center', w: 600 }); });
        }
      }
      // the text to the patient
      const b1 = at(p, 7.02, 7.2, lin), b2 = at(p, 7.24, 7.42, lin), away = at(p, 7.56, 7.72);
      const bub = (k, X, Y, w, s, mine) => within(k * (1 - away), () => push(X + (mine ? 0 : w), Y + 34, 0, pop(k) * (1 - away) || .001, () => {
        const l = mine ? 0 : -w;
        box(l + 6, -34 + 6, w, 62, 24); fill(mine ? E : I); box(l, -34, w, 62, 24); fill(mine ? P : E); stroke(2.8);
        text(s, l + w / 2, 5, 22, { a: 'center', w: 600 });
      }));
      bub(b1, L.bx, L.by, 268, 'Thursday at 9:40?', true); bub(b2, L.bx + 70, L.by + 92, 238, 'Yes, see you then', false);
    }

    /* ---------- station 5: the visit. No ember on the people: the decision stays human ---------- */
    function person(cx, md) {
      push(cx, 0, 0, 1, () => {
        const body = () => { x.beginPath(); x.moveTo(-122, 152); x.bezierCurveTo(-122, 70, -92, 44, -34, 30); x.lineTo(34, 30); x.bezierCurveTo(92, 44, 122, 70, 122, 152); x.closePath(); };
        body(); fill(P); if (!md) { body(); fill(grad(0, 30, 0, 152, .35, .95, G)); } body(); stroke(md ? 4.6 : 3.2);
        box(-20, -8, 40, 50, 14); fill(P); fill(grad(0, 0, 0, 40, .9, .1, G)); stroke(2.8);
        x.beginPath(); x.ellipse(0, -58, 47, 58, 0, 0, TAU); fill(P); stroke(md ? 4.2 : 3.2);
        if (md) {
          x.beginPath(); x.moveTo(-50, -60); x.bezierCurveTo(-58, -128, -14, -132, 4, -124); x.bezierCurveTo(46, -124, 56, -92, 49, -60); x.bezierCurveTo(40, -84, 14, -94, -8, -90); x.bezierCurveTo(-30, -88, -44, -80, -50, -60); x.closePath(); fill(I);
          line(-34, 32, 0, 92, 3); line(34, 32, 0, 92, 3); line(0, 92, 0, 152, 3);
          x.beginPath(); x.moveTo(-26, 36); x.bezierCurveTo(-44, 90, -58, 96, -50, 118); stroke(4); x.beginPath(); x.moveTo(26, 36); x.bezierCurveTo(46, 84, 48, 90, 46, 104); stroke(4); disc(46, 114, 11); fill(P); stroke(4);
        } else {
          x.beginPath(); x.moveTo(-48, -44); x.bezierCurveTo(-66, -120, -28, -136, 4, -132); x.bezierCurveTo(50, -130, 62, -84, 50, -44); x.bezierCurveTo(48, -72, 30, -88, 14, -96); x.bezierCurveTo(-10, -80, -40, -78, -48, -44); x.closePath(); fill(P); fill(G(.85)); stroke(3);
          disc(10, -138, 21); fill(P); fill(G(.85)); stroke(3);
          x.beginPath(); x.moveTo(-26, 34); x.quadraticCurveTo(0, 62, 26, 34); stroke(3);
        }
      });
    }
    const S4 = () => st.N ? { px: 178, s: .82, by: 8 } : { px: 272, s: 1, by: 0 };
    function visit(p, t) {
      const L = S4();
      person(-L.px, false); person(L.px, true);
      const talk = at(p, 9.02, 9.2, lin), bubble = (X, k, dir, ws, ph) => within(k, () => push(X, -196, 0, pop(k), () => {
        x.beginPath(); x.roundRect(-64, -36, 128, 66, 22); fill(P); stroke(2.8); x.beginPath(); x.moveTo(dir * 18, 28); x.lineTo(dir * 30, 50); x.lineTo(dir * 40, 24); fill(P); stroke(2.8); box(dir * 29 - 10, 22, 20, 6); fill(P);
        ws.forEach((w, i) => { const g = clamp((Math.sin(t * 1.6 + ph) + 1.1) * 1.4 - i * .5); line(-42, -14 + i * 16, -42 + w * g, -14 + i * 16, 5, G(1)); });
      }));
      bubble(-L.px + (st.N ? 0 : 78), talk, -1, [80, 62], 0); bubble(L.px - (st.N ? 0 : 78), at(p, 9.12, 9.3, lin), 1, [70, 84], PI);
      const tw = st.N ? 316 : 402;
      box(-tw + 9, 161, tw * 2, 26, 4); fill(I); box(-tw, 152, tw * 2, 26, 4); fill(P); fill(grad(0, 152, 0, 178, .1, .55)); stroke(3.2);
      line(-tw + 50, 180, -tw + 30, 312, 3.2); line(tw - 50, 180, tw - 30, 312, 3.2); line(-tw - 30, 312, tw + 30, 312, 3);
    }
    function pen(p) {
      const k = at(p, 8.98, 9.36, lin); if (k <= 0) return; const L = S4(), arrive = at(p, 8.9, 9.02), s = clamp((p - 9.02) / .3);
      const X = lerp(L.px - 40, lerp(-104, 12, s) * L.s, arrive), Y = lerp(140, L.by - 74 + (284 + Math.sin(s * 22) * 10) * L.s, arrive);
      push(X, Y, .62, 1, () => { x.beginPath(); x.moveTo(0, 0); x.lineTo(-7, -18); x.lineTo(-7, -104); x.lineTo(7, -104); x.lineTo(7, -18); x.closePath(); fill(P); stroke(3); x.beginPath(); x.moveTo(0, 0); x.lineTo(-7, -18); x.lineTo(7, -18); x.closePath(); fill(I); box(-7, -104, 14, 22, 3); fill(I); });
    }

    /* ---------- a halftone sun behind each station, drifting a little slower than the line ---------- */
    const SUNS = [[-150, -40, 330, 2.2, .5], [30, -70, 340, .7, .46], [150, -50, 330, -.6, .5], [-190, 30, 320, 2.6, .46], [0, -70, 350, 1.57, .6]];
    function sun(i, cx, N) {
      const [sx, sy, r, a, v] = SUNS[i], X = i * SP + (N ? sx * .4 : sx) + (cx - i * SP) * .16, R = N ? r * .86 : r, g = x.createLinearGradient(X - Math.cos(a) * R, sy - Math.sin(a) * R, X + Math.cos(a) * R, sy + Math.sin(a) * R);
      g.addColorStop(0, T(v)); g.addColorStop(.62, T(v * .16)); g.addColorStop(1, T(0)); disc(X, sy, R); fill(g);
    }

    /* ---------- the line ---------- */
    function rail(x0, x1, spin) {
      for (let i = Math.floor(x0 / SP) - 1; i <= Math.ceil(x1 / SP); i++) [[.295, -1], [.705, 1]].forEach(([k, s]) => {
        const X = i * SP + 480 + 540 * k, Y = railY(X) + s * 40; if (X < x0 - 80 || X > x1 + 80) return;
        disc(X, Y, 38); fill(P); fill(G(.35)); disc(X, Y, 38); stroke(3); disc(X, Y, 28); stroke(1.8);
        for (let a = 0; a < 3; a++) { const r = spin * s + a * PI / 3; line(X - Math.cos(r) * 27, Y - Math.sin(r) * 27, X + Math.cos(r) * 27, Y + Math.sin(r) * 27, 2); }
        disc(X, Y, 6); fill(I);
      });
      x.beginPath(); const step = 22; for (let X = x0 - 30, f = 1; X <= x1 + 30; X += step, f = 0) f ? x.moveTo(X, railY(X)) : x.lineTo(X, railY(X)); stroke(3.6);
    }

    /* where the carrying agent is, and what it carries */
    const agentX = p => { const a = S1(), b = S2(), c = S3(); return tr(p, [[.5, -1050], [1.06, 0, out], [1.42, 0], [2.16, SP + a.page], [3.02, SP + a.page], [3.36, SP + a.card], [3.52, SP + a.card], [4.16, 2 * SP + b.card], [5.68, 2 * SP + b.card], [6.3, 3 * SP + c.card], [7.7, 3 * SP + c.card], [8.32, 4 * SP], [8.92, 4 * SP], [9.5, 4 * SP + 1300]]); };
    const cam = (p, N) => {
      const X = N
        ? tr(p, [[1.36, 0], [2.2, SP], [3.48, SP], [4.2, 2 * SP], [5.66, 2 * SP], [6.34, 3 * SP], [7.68, 3 * SP], [8.36, 4 * SP], [9.46, 4 * SP], [10.4, 3 * SP]])
        : tr(p, [[1.36, -118], [2.2, SP], [3.48, SP + 24], [4.2, 2 * SP + 6], [5.66, 2 * SP + 16], [6.34, 3 * SP - 6], [7.68, 3 * SP - 6], [8.36, 4 * SP + 6], [9.46, 4 * SP + 6], [10.4, 3 * SP]]);
      const Y = N
        ? tr(p, [[1.36, -14], [2.2, 60], [3.3, 60], [3.5, 17], [5.66, 17], [6.34, 66], [7.68, 66], [8.36, -14], [9.46, -14], [10.4, 0]])
        : tr(p, [[1.36, 0], [2.2, -14], [5.66, -6], [9.46, -6], [10.4, 0]]);
      const dip = (a, b, d) => p > a && p < b ? d * Math.sin(PI * (p - a) / (b - a)) : 0;
      const Z = tr(p, N ? [[-.4, .94], [.9, 1], [9.44, 1], [10.5, .19]] : [[-.4, .92], [.9, 1], [3, 1.03], [8.36, 1], [9.44, 1.02], [10.5, .15]]) - dip(1.4, 2.2, .15) - dip(3.5, 4.2, .15) - dip(5.66, 6.34, .15) - dip(7.68, 8.36, .15);
      return { x: X, y: Y, z: Z };
    };

    /* one full strip of the world, stations caught mid-task: the tile for the pull-back */
    function strip(t) {
      const NB = st.N; st.N = false;
      const each = (i, fn) => { x.save(); x.translate(i * SP, 0); fn(); x.restore(); };
      each(0, () => fax(.62, t)); each(1, () => { push(-205, LINE + DROP, 0, 1, () => page({})); push(212, LINE + DROP, 0, 1, () => record({ row: i => i < 3 ? { t } : null })); });
      each(2, () => { chase(4.95, t); push(-212, LINE + DROP, 0, 1, () => record({ row: i => ({ t, tick: i < 3 ? 1 : 0, ask: 1 }) })); });
      each(3, () => book(7.12, t)); each(4, () => { visit(9.4, t); push(0, -74, 0, 1, () => brief(1)); });
      st.N = NB;
    }

    let tile = null; const TS = .2, TL = -760, TT = -470, TW = 5 * SP, TH = 1060;
    const makeTile = () => {
      const c = document.createElement('canvas'), k = TS * st.px; c.width = Math.ceil(TW * k); c.height = Math.ceil(TH * k);
      const keep = x; x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; x.setTransform(k, 0, 0, k, -TL * k, -TT * k);
      x.lineWidth = 6; const was = thin; thin = 6.8; rail(TL, TL + TW, 0); strip(1.3); thin = was; x = keep; tile = c;
    };

    /* ---------- a frame ---------- */
    function frame(W, H, p, t, sim, px) {
      const N = st.N = W < 900 || W / H < 1.05, c = cam(p, N); st.px = px;
      const base = N ? Math.min(W / 640, (H * .715 - 58) / 832) : Math.min(W / 1270, (H - 84) / 742), z = base * c.z, ox = N ? W / 2 : W * lerp(.635, .5, at(p, 9.46, 10.4)), oy = N ? lerp(29 + H * .3575, H * .5, at(p, 9.46, 10.4)) : lerp(H * .485 + 24, H * .5, at(p, 9.46, 10.4));
      x.setTransform(px, 0, 0, px, 0, 0); x.fillStyle = P; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
      x.setTransform(px * z, 0, 0, px * z, px * (ox - c.x * z), px * (oy - c.y * z));
      const x0 = c.x - ox / z, x1 = c.x + (W - ox) / z, y0 = c.y - oy / z, y1 = c.y + (H - oy) / z;
      const see = i => x1 > i * SP - 520 && x0 < i * SP + 560, far = p > 9.44;

      if (z > base * .5) {                                      // register crosses, for depth
        x.save(); x.translate(c.x * .22, 0); const g = 170; x.beginPath();
        for (let X = Math.floor((x0 - c.x * .22) / g) * g; X < x1 - c.x * .22; X += g) for (let Y = Math.floor(y0 / g) * g; Y < y1; Y += g) { const sx = ox + (X + c.x * .22 - c.x) * z, sy = oy + (Y - c.y) * z; if (N ? sy > H * .69 : (sx < W * .335 && sy > H * .55) || sy > H - 78) continue; x.moveTo(X - 5, Y); x.lineTo(X + 5, Y); x.moveTo(X, Y - 5); x.lineTo(X, Y + 5); }
        stroke(1.5); x.restore();
      }

      const sunk = 1 - at(p, 9.5, 9.9); if (sunk > .02) for (let i = 0; i < 5; i++) if (x1 > i * SP - 700 && x0 < i * SP + 700) { const q = sunk * clamp((1000 - Math.abs(c.x - i * SP)) / 450); if (q > .02) { x.globalAlpha = q; sun(i, c.x, N); x.globalAlpha = 1; } }

      thin = far ? Math.min(6.8, 1.15 / z) : 0;
      if (far) {
        if (!tile) makeTile();
        const flow = at(p, 9.5, 10.1), ROW = 900, rows = Math.ceil((y1 - y0) / ROW / 2) + 1;
        for (let r = -rows; r <= rows; r++) {
          const shift = r ? (r % 2 ? .5 : 0) * SP + r * 210 : 0, yy = r * ROW;
          for (let X = TL + shift - TW * Math.ceil((TL + shift - x0) / TW + 1); X < x1; X += TW) if (X + TW > x0 && !(r === 0 && X === TL)) x.drawImage(tile, X, yy + TT, TW, TH);
        }
      }
      rail(x0, x1, agentX(p) / 40);
      const ax = agentX(p), here = (i, fn) => { if (see(i)) { x.save(); x.translate(i * SP, 0); fn(); x.restore(); } };
      if (far) { here(0, () => fax(.62, t)); here(1, () => { push(-205, LINE + DROP, 0, 1, () => page({})); push(212, LINE + DROP, 0, 1, () => record({ row: i => i < 3 ? { t } : null })); }); here(2, () => { chase(4.95, t); push(-212, LINE + DROP, 0, 1, () => record({ row: i => ({ t, tick: i < 3 ? 1 : 0, ask: 1 }) })); }); here(3, () => book(7.12, t)); }
      else { here(0, () => fax(p, t)); here(1, () => read(p, t, ax)); here(2, () => chase(p, t)); here(3, () => book(p, t)); }
      here(4, () => visit(p, t));

      api.load = [ox + (ax - c.x) * z, oy + (LINE + DROP - c.y) * z, 175 * z, 400 * z];

      /* the carrying agent and its load */
      const th = sim.th, th2 = th * .8;
      if (!far || ax < x1 + 200) wake(ax, sim.v);
      if (p >= 1.16 && p < 3.02) { hang(ax, th, DROP, 1, () => page({ hit: i => clamp((p - scanRow(i) + .05) / .12) })); x.save(); x.translate(SP, 0); scanbar(p); if (p > 2.2 && p < 3.5) read(p, t, ax); x.restore(); }
      if (p >= 3.02 && p < 3.44) { x.save(); x.translate(SP, 0); const k = (p - 3.02) / .42; push(S1().page - k * 60, LINE + DROP + k * k * 1300, -k * .7, 1, () => page({})); if (p > 3.02) read(p, t, ax); x.restore(); }
      const row = i => ({ t, ask: p > 4.3, found: i === 3 ? at(p, 5.56, 5.6) : 0, tick: i < 3 ? clamp((p - 4.16 - i * .08) / .14) : clamp((p - 5.58) / .14) });
      if (p >= 3.42 && p < 6.62) hang(ax, th2, DROP, 1, () => record({ row }));
      if (p >= 6.62 && p < 7) { x.save(); x.translate(3 * SP, 0); const k = at(p, 6.62, 6.98), [X, Y] = cell(SLOT.c, SLOT.r), L = S3(); const s = lerp(1, .2, k), w = lerp(L.card, X, k), h = lerp(LINE + DROP, Y - 24, k) - Math.sin(PI * k) * 90; for (let g = 4; g > 0; g--) { const kk = clamp(k - g * .05); if (k > .04) { const sg = lerp(1, .2, kk); box(lerp(L.card, X, kk) - 168 * sg, lerp(LINE + DROP, Y - 24, kk) - Math.sin(PI * kk) * 90, 336 * sg, CARD.h * sg, 6); fill(T(.1 * (5 - g))); } } push(w, h, Math.sin(PI * k) * .22, s, () => record({ row })); x.restore(); }
      if (p >= 7.36 && p < 7.68) { x.save(); x.translate(3 * SP, 0); const k = at(p, 7.36, 7.66), [X, Y] = cell(SLOT.c, SLOT.r), L = S3(); push(lerp(X, L.card, k), lerp(Y - 20, LINE + DROP, k) - Math.sin(PI * k) * 80, -Math.sin(PI * k) * .2, lerp(.12, 1, k), () => brief()); x.restore(); }
      const L4 = S4(), low = at(p, 8.4, 8.82);
      if (p >= 7.66 && p < 8.86) hang(ax, th2, lerp(DROP, L4.by - 74 - LINE, low), lerp(1, L4.s, low), () => brief());
      if (p >= 8.86) { x.save(); x.translate(4 * SP, 0); push(0, L4.by - 74, 0, L4.s, () => brief(at(p, 9.02, 9.32, lin))); if (!far) pen(p); x.restore(); const up = at(p, 8.86, 8.96); if (up < 1) line(ax, railY(ax) + 18, ax, lerp(L4.by - 80, LINE + 24, up), 2.4); }
      if (p > .45 && ax < x1 + 100) agent(ax, railY(ax), ax / 46 + t * .25, 1, clamp((p - 1.08) / .2) || (p > 3.4 ? clamp((p - 3.42) / .2) : 0));
      if (p > 4.3 && p < 5.7) { x.save(); x.translate(2 * SP, 0); errand(p, t); x.restore(); }

      if (far) {                                                // everyone else's referrals
        const flow = at(p, 9.62, 10.2), ROW = 900, rows = Math.ceil((y1 - y0) / ROW / 2) + 1, gap = 300, near = z > base * .27;
        for (let r = -rows; r <= rows; r++) {
          const shift = r ? (r % 2 ? .5 : 0) * SP + r * 210 : 0, v = 230 + 60 * rnd(r + 20), o = (t * v + rnd(r + 40) * gap) % gap;
          for (let X = Math.floor((x0 - gap) / gap) * gap + o; X < x1 + gap; X += gap) {
            const id = Math.round((X - o) / gap) - Math.floor((t * v + rnd(r + 40) * gap) / gap); if (rnd(id * 3.1 + r * 17) > flow) continue;
            const y = r * ROW + railY(X - shift); if (near) { if (X > ax - 160 && X < ax + 160 && !r) continue; push(X, y, Math.sin(t * 2 + id) * .09, 1, () => { if (rnd(id + r) > .34) { line(0, 18, 0, 44, 3); push(0, 44, 0, .46, () => page({})); } }); agent(X, y, X / 46, .82); continue; }
            push(X, y, Math.sin(t * 2 + id) * .09, 1, () => { if (rnd(id + r) > .34) { box(-58, 56, 132, 168, 5); fill(E); box(-70, 44, 132, 168, 5); fill(P); stroke(7); line(-44, 84, 36, 84, 9); line(-44, 116, 20, 116, 9, G(1)); line(-44, 146, 30, 146, 9, G(1)); } disc(0, 0, 40); fill(E); });
          }
        }
      }

      /* the page goes to solid ember for the last line */
      const d = clamp((p - 10.42) / .62);
      if (d > 0) {
        x.setTransform(px, 0, 0, px, 0, 0); const R = Math.hypot(W, H) * .62, k = d * 1.9, g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, R);
        for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `rgba(255,0,0,${clamp(k - i / 6 * .9)})`);
        x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
        const cover = clamp((d - .45) / .5); if (cover > 0) { x.globalAlpha = cover; x.fillStyle = '#f00'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
        const e = at(p, 11, 11.5), h = Math.min(170, H * .2) * e; if (h > 2) { x.fillStyle = grad(0, H - h, 0, H, 1, 0); x.fillRect(0, H - h, W, h + 1); }
      }
    }
    const api = { frame, agentX, load: null, drop() { tile = null; } }; return api;
  }

  /* ---------- the print ---------- */
  const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
  const FRAG = `
precision highp float;
uniform vec2 u_res; uniform sampler2D u_tex; uniform float u_px;
const vec3 PAPER = vec3(.98039, .96863, .95294);
const vec3 EMBER = vec3(1., .3098, 0.);
const vec3 CHAR = vec3(.0784, .0431, .0275);
float hash(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 hash4(vec2 p){ vec4 q = fract(p.xyxy * vec4(.1031, .103, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
// rotated AM dots with a little per-dot roughness; the four nearest cells cover every overlap
float screen(vec2 p, float cell, float ang, float tone, vec2 seed){
  if (tone < .012) return 0.;
  float c = cos(ang), s = sin(ang), aa = .8 / cell; vec2 q = mat2(c, -s, s, c) * p / cell, i = floor(q), f = fract(q), o = step(.5, f) - 1.;
  tone += (noise(q / 3.1 + seed) - .5) * .16 * (1. - tone) * tone * 4.;
  float cover = 0.;
  for (int y = 0; y <= 1; y++) for (int x = 0; x <= 1; x++) {
    vec2 n = o + vec2(float(x), float(y)); vec4 h = hash4(i + n + seed);
    float r = .7071 * sqrt(max(tone, 0.)) * (.92 + .16 * h.w);
    cover = max(cover, 1. - smoothstep(r - aa, r + aa, length(f - n - .5 - (h.xy - .5) * .08)));
  }
  return max(cover * smoothstep(.012, .05, tone), smoothstep(.95, .985, tone));
}
void main(){
  vec2 fc = gl_FragCoord.xy, mid = .5 * u_res;
  // the ember drum is fed a touch out of register with the ink drum
  vec2 fo = mat2(1., .0012, -.0012, 1.) * (fc - mid) + mid + u_px * vec2(1.5, -1.2);
  vec2 feed = fc / u_px;
  vec3 B = texture2D(u_tex, fc / u_res).rgb, O = texture2D(u_tex, fo / u_res).rgb;
  float tooth = noise(feed / 1.4);
  float lineB = smoothstep(.5, .68, B.g + (tooth - .5) * .12), lineO = smoothstep(.4, .62, O.b + (tooth - .5) * .12);
  float shade = B.g < .5 ? B.g / .43 * .62 : 0.;
  float coverO = max(screen(fo, 5.2 * u_px, .2618, O.r, vec2(13., 7.)), lineO);
  float coverB = max(screen(fc, 4.6 * u_px, .7854, shade, vec2(41., 23.)), lineB);
  float mottleO = noise(feed / vec2(120., 34.)) * .6 + noise(feed / vec2(26., 12.) + 17.) * .4;
  float mottleB = noise(feed / vec2(120., 34.) + 41.) * .6 + noise(feed / vec2(26., 12.) + 63.) * .4;
  vec3 color = PAPER;
  color *= mix(vec3(1.), EMBER, coverO * (.9 + .1 * mottleO));
  color *= mix(vec3(1.), CHAR, coverB * (.93 + .07 * mottleB));
  gl_FragColor = vec4(color, 1.);
}`;
  function printer(canvas, keep) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: !!keep, powerPreference: 'high-performance' }); if (!gl) return null;
    const sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
    const uR = gl.getUniformLocation(pr, 'u_res'), uP = gl.getUniformLocation(pr, 'u_px');
    return (src, px) => { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uP, px); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  }

  /* the load swings from the agent: a damped pendulum pushed by the agent's real acceleration */
  const pendulum = () => ({ th: 0, w: 0, v: 0, ax: null, step(ax, dt) {
    if (this.ax === null || dt <= 0) { this.ax = ax; return; }
    const v = clamp((ax - this.ax) / dt, -5200, 5200), a = clamp((v - this.v) / dt, -16000, 16000); this.ax = ax; this.v = lerp(this.v, v, .55);
    const n = 4, h = Math.min(dt, .05) / n; for (let i = 0; i < n; i++) { this.w += (-46 * Math.sin(this.th) - this.w * 3.4 + a * .0036 * Math.cos(this.th)) * h; this.th = clamp(this.th + this.w * h, -.62, .62); }
  } });

  function mount(sec) {
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const stage = sec.querySelector('.film-stage'), canvas = stage.querySelector('canvas'), caps = [...sec.querySelectorAll('.film-caps > li')], stops = [...sec.querySelectorAll('.film-nav button')], fillBar = sec.querySelector('.film-nav i');
    const src = document.createElement('canvas'), ctx = src.getContext('2d', { alpha: false }), print = printer(canvas); if (!print) return false;
    const pt = painter(ctx), sim = pendulum(); let W = 0, H = 0, px = 1, top = 0, span = 1, cur = null, raf = 0, last = 0, clock = 0, cap = -2, live = false, hold = 0;
    const size = () => {
      W = stage.clientWidth; H = stage.clientHeight; px = Math.min(devicePixelRatio || 1, W < 720 ? 2 : 1.6, Math.sqrt(2.7e6 / (W * H)));
      src.width = canvas.width = Math.round(W * px); src.height = canvas.height = Math.round(H * px); pt.drop();
      top = sec.getBoundingClientRect().top + scrollY; span = Math.max(1, sec.offsetHeight - H); hold = 0;
    };
    const goal = () => clamp((scrollY - top + H * LEAD) / (span + H * LEAD) * LAST, -1.2, LAST);
    const say = p => {
      const i = CAPS.findIndex(([a, b]) => p >= a && p < b); if (i !== cap) { cap = i; caps.forEach((c, j) => c.classList.toggle('on', j === i)); }
      stage.classList.toggle('wide', p > 9.9);
      let s = 0; for (let j = 0; j < STOPS.length; j++) if (p >= CAPS[j][0]) s = j;  // the lit step follows the caption
      stops.forEach((b, j) => b.toggleAttribute('data-on', j === s && p > -.2)); if (fillBar) fillBar.style.transform = `scaleX(${clamp(p / STOPS[STOPS.length - 1]).toFixed(4)})`;
    };
    const loop = now => {
      raf = live ? requestAnimationFrame(loop) : 0; const dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
      const g = goal(); if (cur === null) cur = g; const was = cur; cur += (g - cur) * (1 - Math.exp(-dt * 8.5)); if (Math.abs(g - cur) < .0004) cur = g;
      clock += dt; sim.step(pt.agentX(cur), dt || .016); say(cur);
      // at rest the print only needs a slow idle: 30 frames a second, fewer once the last line is up
      const still = was === cur && Math.abs(sim.w) < .02; hold += dt; if (still && hold < .03) return; hold = 0;
      pt.frame(W, H, cur, clock, sim, px); print(src, px);
    };
    const wake = v => { live = v; if (v && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
    size(); let rs = 0; addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { if (stage.clientWidth !== W || Math.abs(stage.clientHeight - H) > 1) size(); else top = sec.getBoundingClientRect().top + scrollY; }); });
    if ('ResizeObserver' in window) new ResizeObserver(() => { top = sec.getBoundingClientRect().top + scrollY; }).observe(document.body);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); wake(false); sec.classList.add('plain'); });
    stops.forEach((b, j) => b.addEventListener('click', () => scrollTo({ top: top - H * LEAD + STOPS[j] / LAST * (span + H * LEAD), behavior: 'smooth' })));
    new IntersectionObserver(es => wake(es[0].isIntersecting && !document.hidden), { rootMargin: '120px 0px' }).observe(stage);
    document.addEventListener('visibilitychange', () => { const r = stage.getBoundingClientRect(); wake(!document.hidden && r.bottom > 0 && r.top < innerHeight); });
    Promise.all(['500 40px "Newsreader Display"', '600 20px Inter', '450 20px Inter'].map(f => document.fonts.load(f))).then(() => { pt.drop(); hold = 9; });
    if (fine) stage.addEventListener('pointermove', e => { const h = pt.load; if (h && cur > 1.1 && cur < 8.8 && Math.abs(e.clientX - h[0]) < h[2] && e.clientY > h[1] && e.clientY < h[1] + h[3]) { sim.w = clamp(sim.w - e.movementX * .055, -7, 7); hold = 9; } }, { passive: true });
    sec.classList.add('ready'); return true;
  }
  /* still frames and video use the same painter: Film.bench(canvas, W, H, px) -> (p, t, dt) => draws */
  const bench = (canvas, W, H, px) => { const s = document.createElement('canvas'); s.width = canvas.width = Math.round(W * px); s.height = canvas.height = Math.round(H * px); const c = s.getContext('2d', { alpha: false }), pr = printer(canvas, true), pt = painter(c), sim = pendulum(); return (p, t, dt = 0) => { sim.step(pt.agentX(p), dt); pt.frame(W, H, p, t, sim, px); pr(s, px); }; };
  window.Film = { mount, bench, printer, END };
})();
