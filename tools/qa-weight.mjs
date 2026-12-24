// usage: node tools/qa-weight.mjs <url> <w> <h> <dpr> <mobile 0|1> [hoverWriting 0|1]
// Loads the page in headless Chrome, reports bytes transferred by type, request count,
// first contentful paint, the largest contentful paint and, optionally, how long the
// first Writing-row hover takes to show its cover.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [url, w, h, dpr, mob, hover] = process.argv.slice(2);
const port = 9333 + Math.floor(Math.random() * 400);
const CH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const prof = fs.mkdtempSync(process.cwd() + '/cdpprof-');
const ch = spawn(CH, ['--headless=new', `--remote-debugging-port=${port}`, '--remote-allow-origins=*', '--hide-scrollbars', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let list; for (let i = 0; i < 60; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
let id = 0; const pending = new Map(); const reqs = new Map();
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Network.responseReceived') { const r = reqs.get(m.params.requestId) || {}; r.url = m.params.response.url; r.type = m.params.type; reqs.set(m.params.requestId, r); }
  if (m.method === 'Network.loadingFinished') { const r = reqs.get(m.params.requestId) || {}; r.bytes = m.params.encodedDataLength; reqs.set(m.params.requestId, r); }
});
await new Promise(r => { if (ws.readyState === 1) r(); else ws.addEventListener('open', r); });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: +dpr, mobile: mob === '1' });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__lcp=0; new PerformanceObserver(l=>{for(const e of l.getEntries()) window.__lcp=e.startTime}).observe({type:'largest-contentful-paint', buffered:true});` });
await send('Page.navigate', { url });
await sleep(4500);
const perf = await ev(`({fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0), lcp: Math.round(window.__lcp), load: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd)})`);
const initial = [...reqs.values()].filter(r => r.bytes != null);
const sum = a => a.reduce((s, r) => s + r.bytes, 0);
const by = {}; for (const r of initial) { const t = r.type || 'Other'; by[t] = (by[t] || 0) + r.bytes; }
console.log(JSON.stringify({ viewport: `${w}x${h}@${dpr}`, requests: initial.length, totalKB: Math.round(sum(initial) / 1024), byTypeKB: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round(v / 1024)])), ...perf }));
console.log('heaviest:', initial.sort((a, b) => b.bytes - a.bytes).slice(0, 6).map(r => `${Math.round(r.bytes / 1024)}K ${r.url.replace(/^https?:\/\/[^/]+/, '')}`).join(' | '));
if (hover === '1') {
  // scroll Writing into view (lets the page warm covers), wait, then hover the first row and time the cover
  await ev(`document.getElementById('writing').scrollIntoView(); 1`);
  await sleep(2500);
  const pos = await ev(`(() => { const r = document.querySelector('.posts a').getBoundingClientRect(); return {x: r.left + 40, y: r.top + 10}; })()`);
  const t0 = Date.now();
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pos.x, y: pos.y });
  let shown = -1;
  for (let i = 0; i < 100; i++) { const ok = await ev(`(() => { const im = document.querySelector('#peek img.show'); return !!(im && im.complete && im.naturalWidth); })()`); if (ok) { shown = Date.now() - t0; break; } await sleep(20); }
  const coverBytes = sum([...reqs.values()].filter(r => r.bytes != null && /covers\//.test(r.url || '')));
  console.log(JSON.stringify({ firstHoverToCoverMs: shown, coverKBfetched: Math.round(coverBytes / 1024) }));
}
ws.close(); await new Promise(r => { ch.once('exit', r); ch.kill(); setTimeout(r, 3000); }); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
process.exit(0);
