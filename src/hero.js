/*
 * The hero on peterphua.ca: paperwork that prints a portrait.
 * Every halftone dot of the two portrait plates starts as part of a faxed page. The pages drift in, break up, and
 * the dots land in register; the finished artwork fades in on top. Pointer: a lens back to the loose dots.
 * Click or tap: back to paperwork. Scroll: the dots fall and settle on the line below.
 */
(() => {
  'use strict';
  const PAGES = 14, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
  const io = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const VERT = `
attribute vec4 a_doc;   // x, y on the page (px), page index, dot radius on the page
attribute vec4 a_art;   // x, y in the portrait (0..1), dot radius there, plate (0 ember, 1 ink)
attribute vec4 a_r;
uniform vec4 u_pg[${PAGES}]; uniform vec4 u_box; uniform vec2 u_res; uniform vec4 u_ptr;
uniform float u_px, u_t, u_k, u_d, u_art, u_in, u_floor; varying float v_a; varying float v_ink; varying float v_r;
float ease(float k){ return k * k * (3. - 2. * k); }
void main(){
  vec4 g = u_pg[int(a_doc.z + .5)];
  float c = cos(g.z), s = sin(g.z), tilt = .74 + .26 * cos(u_t * .9 + a_doc.z * 1.7);
  vec2 q = vec2(a_doc.x * tilt, a_doc.y) * g.w, doc = g.xy + mat2(c, s, -s, c) * q;
  vec2 home = u_box.xy + a_art.xy * u_box.zw;
  // paperwork -> portrait, left to right with some scatter
  float late = .42 * (a_r.x * .45 + a_art.x * .3 + a_art.y * .25), k = ease(clamp((u_k - late) / .58, 0., 1.));
  vec2 dl = home - doc, pos = mix(doc, home, k) + vec2(-dl.y, dl.x) * sin(k * 3.14159) * (a_r.y - .35) * .34;
  float r = mix(a_doc.w * g.w, a_art.z, k), a = mix(u_in, 1., k);
  // finished: the artwork takes over; dots show only through the lens and where the portrait frays at the bottom
  float hide = u_art * step(.999, k), show = 0.;
  vec2 away = home - u_ptr.xy; float dist = length(away), lens = u_ptr.z * (1. - smoothstep(u_ptr.w * .55, u_ptr.w * 1.12, dist));
  pos += (away / max(dist, 1.)) * lens * (16. + 34. * a_r.x) + vec2(sin(u_t * 1.7 + a_r.x * 40.), cos(u_t * 1.3 + a_r.y * 40.)) * lens * 7.;
  show = max(show, smoothstep(.02, .3, lens));
  show = max(show, smoothstep(.66, .84, a_art.y) * k * step(a_art.y, .8 + .24 * a_r.y * a_r.y));
  float fray = step(.76, a_art.y) * step(a_r.z, .42) * k * (1. - u_d), life = fract(u_t * .085 * (.7 + a_r.w) + a_r.x);
  pos += fray * vec2(sin(life * 5. + a_r.y * 9.) * 26. * life + (a_r.y - .5) * 50. * life, life * life * 150.); r *= 1. - fray * life * .55;
  float low = step(u_floor, u_res.y - 4.); if (fray > 0.) a *= 1. - low * smoothstep(u_floor - 16., u_floor, pos.y);
  if (fray > 0.) show = smoothstep(0., .1, life) * (1. - smoothstep(.62, 1., life));
  a *= mix(1., show, hide);
  // scrolling away: the dots fall and settle on the line
  float lt = .5 * ((1. - a_art.y) * .7 + a_r.x * .3), f = clamp((u_d - lt) / .5, 0., 1.);
  if (u_d > 0.) { vec2 fl = vec2(home.x + (a_r.y - .5) * u_res.x * .9, u_floor - 1.5 - a_r.w * 5. * step(.8, a_r.z)); fl.x = mix(fl.x, home.x + (a_r.y - .5) * u_res.x * .5, low); pos = mix(pos, vec2(mix(pos.x, fl.x, ease(f)), mix(pos.y, fl.y, f * f)), step(.0001, f)); a = max(a, smoothstep(0., .05, u_d)); r = mix(r, 1.5, f); a *= 1. - low * smoothstep(.75, 1., u_d); }
  a *= 1. - low * smoothstep(u_floor, u_floor + 7., pos.y);          // phones: never over the text
  v_a = a; v_ink = a_art.w; v_r = r * u_px;
  gl_Position = a < .004 ? vec4(2., 2., 0., 1.) : vec4(pos.x / u_res.x * 2. - 1., 1. - pos.y / u_res.y * 2., 0., 1.);
  gl_PointSize = 2. * r * u_px + 2.;
}`;
  const FRAG = `
precision mediump float; varying float v_a; varying float v_ink; varying float v_r;
void main(){ float d = length(gl_PointCoord - .5) * (2. * v_r + 2.), a = v_a * (1. - smoothstep(v_r - .6, v_r + .6, d)); if (a < .01) discard; vec3 c = mix(vec3(1., .31, 0.), vec3(.078, .043, .027), v_ink); gl_FragColor = vec4(c * a, a); }`;

  /* read the two plates at halftone pitch: [x, y, radius, plate] with x and y in 0..1 */
  function dots(imgs, across) {
    const n = 240, res = [];
    imgs.forEach((im, ink) => {
      const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.drawImage(im, 0, 0, n, n);
      const px = x.getImageData(0, 0, n, n).data, ang = ink ? Math.PI / 4 : Math.PI / 12, cs = Math.cos(ang), sn = Math.sin(ang), step = 1 / across, m = Math.ceil(across * .75);
      for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) {
        const X = .5 + (i * cs - j * sn) * step, Y = .5 + (i * sn + j * cs) * step; if (X < 0 || X >= 1 || Y < 0 || Y >= 1) continue;
        let v = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = (clamp(Math.floor(Y * n) + a, 0, n - 1) * n + clamp(Math.floor(X * n) + b, 0, n - 1)) * 4; v += ink ? 255 - px[q] : (255 - px[q + 1]) * 1.44; }
        v = clamp(v / 9 / 255); if (v > .1) res.push([X, Y, Math.sqrt(v) * .66, ink]);
      }
    });
    return res;
  }

  function mount(hero, opt) {
    const art = hero.querySelector('.art'), sticker = hero.querySelector('.sticker'), canvas = document.createElement('canvas'); canvas.className = 'dots'; canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true }); if (!gl) return false;
    const plates = [sticker.querySelector('.em'), sticker.querySelector('.ik')];
    hero.prepend(canvas);
    const sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
    const U = {}; ['u_pg', 'u_box', 'u_res', 'u_ptr', 'u_px', 'u_t', 'u_k', 'u_d', 'u_art', 'u_in', 'u_floor'].forEach(n => { U[n] = gl.getUniformLocation(pr, n); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let W = 0, H = 0, px = 1, count = 0, box = [0, 0, 1, 1], raf = 0, last = 0, t = 0, live = true, shown = -1;
    /* one small machine: load -> land -> rest -> (shuffle) -> land */
    const S = { state: 'load', at: 0, k: 0, art: 0 }, ptr = { x: 0, y: 0, v: 0, on: false };
    const pg = new Float32Array(PAGES * 4);

    const build = () => {
      const phone = W < 900, across = phone ? 82 : 92, list = dots(plates, across), pitch = box[2] / across, n = list.length, buf = new Float32Array(n * 12), used = [0, 0], tot = [0, 0]; list.forEach(d => { tot[d[3]]++; });
      const pw = 116, ph = 150;
      list.forEach(([X, Y, r, ink], i) => {
        const j = used[ink]++, page = j % PAGES, s = Math.floor(j / PAGES), per = tot[ink] / PAGES; let dx, dy, dr;
        if (ink) {                                                   // ink: the sheet's edge, then its lines of type
          const edge = Math.floor(per * .36);
          if (s < edge) { const u = s / edge * 2 * (pw + ph); [dx, dy] = u < pw ? [u, 0] : u < pw + ph ? [pw, u - pw] : u < 2 * pw + ph ? [2 * pw + ph - u, ph] : [0, 2 * (pw + ph) - u]; dr = 1.15; }
          else { const m = s - edge, tot2 = per - edge, u = m / tot2 * 9, row = Math.floor(u), len = [.5, .84, .74, .86, .4, .8, .86, .62, .34][row] || .5; dx = 14 + (u - row) * len * (pw - 22); dy = 22 + row * 13.4; dr = row ? 1.25 : 2.3; }
        } else {                                                     // ember: the offset plate behind the sheet
          const u = s / per; if (u < .72) { const w = u / .72 * (pw + ph); [dx, dy] = w < ph ? [pw + 4 + (s % 2) * 3, 7 + w] : [7 + w - ph, ph + 4 + (s % 2) * 3]; dr = 1.9; } else { const w = (u - .72) / .28; dx = 14 + (w * 5 % 1) * 40; dy = 112 + Math.floor(w * 5) * 5; dr = 1.7; }
        }
        const o = i * 12; buf.set([dx - pw / 2, dy - ph / 2, page, dr, X, Y, r * pitch, ink, rnd(i), rnd(i + .37), rnd(i + .71), rnd(i + .13)], o);
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
      ['a_doc', 'a_art', 'a_r'].forEach((nm, i) => { const l = gl.getAttribLocation(pr, nm); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, i * 16); });
      count = n;
    };
    const size = () => {
      const r = canvas.getBoundingClientRect(), b = art.getBoundingClientRect(), was = box[2]; W = r.width; H = r.height; px = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * px); canvas.height = Math.round(H * px); gl.viewport(0, 0, canvas.width, canvas.height);
      box = [b.left - r.left, b.top - r.top, b.width, b.height]; if (count && Math.abs(was - box[2]) > 1) build();
    };
    const pose = (i, u, seed) => {                                   // where page i floats
      const cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2, a = i / PAGES * Math.PI * 2 + rnd(i + seed) * .7, R = Math.min(W < 900 ? W * .6 : 560, W * .5) * (.42 + .62 * rnd(i + 31 + seed));
      const sc = (W < 900 ? .62 : .92) + .5 * rnd(i + 7 + seed), dr = u * (14 + 16 * rnd(i + 3));
      pg[i * 4] = cx + Math.cos(a) * R + dr * Math.cos(a + 1.9); pg[i * 4 + 1] = cy + Math.sin(a) * R * .62 + Math.sin(u * 1.1 + i) * 9; pg[i * 4 + 2] = (rnd(i + 12 + seed) - .5) * 1 + Math.sin(u * .7 + i * 2) * .14; pg[i * 4 + 3] = sc;
    };
    let seed = 0; const go = s => { S.state = s; S.at = t; };
    const step = dt => {
      const u = t - S.at;
      if (S.state === 'load') { S.k = 0; S.art = 0; if (count && u > (opt.quick ? .1 : .5)) go('land'); }
      else if (S.state === 'land') { S.k = clamp(u / 1.55); S.art = clamp((u - 1.25) / .5); if (u > 1.8) { S.k = S.art = 1; go('rest'); opt.done && opt.done(); } }
      else if (S.state === 'shuffle') { S.art = 0; S.k = 1 - io(clamp(u / .85)); if (u > 1.7) go('land'); }
      ptr.v += ((ptr.on && S.state === 'rest' ? 1 : 0) - ptr.v) * (1 - Math.exp(-dt * 9));
    };
    const loop = now => {
      raf = live ? requestAnimationFrame(loop) : 0; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; t += dt; step(dt); if (!count) return;
      const d = clamp((scrollY - H * .1) / (W < 900 ? box[3] * .8 : H * .62)) * (S.state === 'load' ? 0 : 1), show = S.art * (1 - clamp(d / .08)), R = Math.min(96, box[2] * .23);
      if (S.k < 1 || S.state !== 'rest') for (let i = 0; i < PAGES; i++) pose(i, t, seed);
      if (show !== shown) { sticker.style.opacity = show; shown = show; }
      const hole = ptr.v > .01 ? ptr.v * R : 0; sticker.style.setProperty('--hole', hole.toFixed(1) + 'px'); if (hole) { sticker.style.setProperty('--hx', (ptr.x - box[0]).toFixed(1) + 'px'); sticker.style.setProperty('--hy', (ptr.y - box[1]).toFixed(1) + 'px'); }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4fv(U.u_pg, pg); gl.uniform4f(U.u_box, ...box); gl.uniform2f(U.u_res, W, H); gl.uniform4f(U.u_ptr, ptr.x, ptr.y, ptr.v * (1 - clamp(d * 4)), R); gl.uniform1f(U.u_px, px); gl.uniform1f(U.u_t, t); gl.uniform1f(U.u_k, S.k); gl.uniform1f(U.u_d, d); gl.uniform1f(U.u_art, show); gl.uniform1f(U.u_in, clamp(t / .35)); gl.uniform1f(U.u_floor, W < 900 ? box[1] + box[3] + 16 : H);
      gl.drawArrays(gl.POINTS, 0, count);
    };
    const wake = v => { live = v; if (v && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
    size(); Promise.all(plates.map(im => im.decode ? im.decode() : new Promise(r => { im.onload = r; }))).then(() => { size(); build(); }).catch(() => { opt.fail && opt.fail(); });
    let rs = 0; addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(size); });
    new IntersectionObserver(es => wake(es[0].isIntersecting && !document.hidden)).observe(canvas); document.addEventListener('visibilitychange', () => wake(!document.hidden && scrollY < H));
    if (opt.fine) { hero.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.on = ptr.x > box[0] + box[2] * .1 && ptr.x < box[0] + box[2] * .9 && ptr.y > box[1] && ptr.y < box[1] + box[3]; }, { passive: true }); hero.addEventListener('pointerleave', () => { ptr.on = false; }); }
    art.addEventListener('click', () => { if (S.state === 'rest') { seed += 9; go('shuffle'); } });
    canvas.addEventListener('webglcontextlost', () => { wake(false); sticker.style.opacity = 1; canvas.remove(); });
    wake(true); return true;
  }
  window.Hero = { mount };
})();
