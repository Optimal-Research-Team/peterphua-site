// usage: node tools/qa-shot.mjs <url> <selector> <out.png> <w> <h> <dpr> <mobile 0|1> [waitMs] [js-before-shot]
// Scrolls the element into view (so lazy figures build), waits, then screenshots just that element.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [url, sel, out, w, h, dpr, mob, wait = '3500', pre = ''] = process.argv.slice(2);
const port = 9333 + Math.floor(Math.random() * 400);
const CH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const prof = fs.mkdtempSync(process.cwd() + '/cdpprof-');
const ch = spawn(CH, ['--headless=new', `--remote-debugging-port=${port}`, '--remote-allow-origins=*', '--hide-scrollbars', '--enable-unsafe-swiftshader', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let list; for (let i = 0; i < 60; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + m.params.exceptionDetails.exception?.description?.slice(0, 200)); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('ERR ' + JSON.stringify(m.params.args.map(a => a.value || a.description)).slice(0, 200)); });
await new Promise(r => { if (ws.readyState === 1) r(); else ws.addEventListener('open', r); });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: +dpr, mobile: mob === '1' });
await send('Page.navigate', { url });
await sleep(1500);
await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block: 'start'}); 1`);
await sleep(+wait);
if (pre) { console.log('pre:', JSON.stringify(await ev(pre))); await sleep(900); }
const box = await ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return {x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height}; })()`);
const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: box.x, y: box.y, width: box.w, height: Math.min(box.h, 4000), scale: 1 } });
fs.writeFileSync(out, Buffer.from(r.result.data, 'base64'));
console.log(JSON.stringify({ box, logs }));
ws.close(); await new Promise(r => { ch.once('exit', r); ch.kill(); setTimeout(r, 3000); }); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
process.exit(0);
