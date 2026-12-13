const $ = s => document.querySelector(s);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('sc-' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('sc-' + k, JSON.stringify(v)); } catch {} };
const cfg = load('cfg', { light: false, vib: true, snd: false, prec: 10, deg: true });
let history = load('hist', []), expr = '', done = false, audio;
const fmt = n => String(Number(n.toPrecision(+cfg.prec))).replace('e', 'E');

function show() { $('#expr').textContent = expr; $('#angle').textContent = cfg.deg ? 'DEG' : 'RAD'; }
function press(k) {
  if (cfg.vib) navigator.vibrate?.(12);
  if (cfg.snd) { audio ||= new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(); g.gain.value = .04; o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + .04); }
  if (k === 'AC') { expr = ''; $('#result').textContent = '0'; }
  else if (k === '⌫') expr = expr.replace(/(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|log\(|ln\(|√\(|.)$/, '');
  else if (k === '=') {
    if (!expr) return;
    try { const r = fmt(calculate(expr, cfg.deg)); $('#result').textContent = r; history = [[expr, r, cfg.deg ? 'DEG' : 'RAD'], ...history].slice(0, 100); save('hist', history); done = true; }
    catch (e) { $('#result').textContent = e.message; }
    return show();
  } else {
    if (done) { const r = $('#result').textContent; expr = /^([+×÷^!%]|−)/.test(k) ? (r.startsWith('-') || r.includes('E') ? `(${r})` : r) : ''; }
    expr += /^(a?(sin|cos|tan)|log|ln|√)$/.test(k) ? k + '(' : k;
  }
  done = false; show();
}
function pad(id, keys) {
  for (const k of keys.split(' ')) {
    const b = document.createElement('button'); b.textContent = k; b.onclick = () => press(k);
    if ('÷×−+%'.includes(k)) b.className = 'op'; if (k === '=') b.className = 'eq';
    $(id).append(b);
  }
}
pad('#basic', 'AC ⌫ % ÷ 7 8 9 × 4 5 6 − 1 2 3 + 00 0 . =');
pad('#sci', 'sin cos tan ^ asin acos atan ! log ln √ π ( ) e');
$('#mode').onclick = () => { const s = $('#sci'); s.hidden = !s.hidden; $('#mode').textContent = s.hidden ? 'Scientific' : 'Standard'; };
$('#angle').onclick = () => { cfg.deg = !cfg.deg; save('cfg', cfg); done = false; show(); };
$('#copy').onclick = async () => { try { await navigator.clipboard.writeText($('#result').textContent); $('#copy').textContent = 'Copied'; } catch { $('#copy').textContent = 'Copy failed'; } setTimeout(() => $('#copy').textContent = 'Copy', 1500); };
$('#share').onclick = () => { const text = `${expr} = ${$('#result').textContent}`; navigator.share ? navigator.share({ text }).catch(() => {}) : $('#copy').click(); };
addEventListener('keydown', e => {
  if ($('#calc').hidden || e.ctrlKey || e.metaKey) return;
  const k = { Enter: '=', Backspace: '⌫', Escape: 'AC', '*': '×', '/': '÷', '-': '−' }[e.key] || e.key;
  if (/^([\d.+%^!()=e⌫×÷−]|AC)$/.test(k)) { e.preventDefault(); press(k); }
});

function tab(name) {
  document.querySelectorAll('section').forEach(s => s.hidden = s.id !== name);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  if (name === 'hist') {
    $('#list').replaceChildren(...history.map(([x, r, a]) => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = `${x} = ${r} (${a})`; b.onclick = () => { expr = x; cfg.deg = a === 'DEG'; done = false; show(); tab('calc'); }; li.append(b); return li; }));
    if (!history.length) $('#list').textContent = 'Your calculations will appear here.';
  }
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => tab(b.dataset.tab));
$('#wipe').onclick = () => { history = []; save('hist', history); tab('hist'); };

// Converter: each value is the size of one unit in the category's base unit
const U = {
  Currency: {},
  Length: { m: 1, km: 1000, cm: .01, mm: .001, inch: .0254, foot: .3048, yard: .9144, mile: 1609.344 },
  Area: { 'm²': 1, 'km²': 1e6, 'ft²': .09290304, acre: 4046.8564224, hectare: 10000 },
  Volume: { litre: 1, ml: .001, 'm³': 1000, 'US gallon': 3.785411784, 'US cup': .2365882365 },
  Weight: { kg: 1, g: .001, mg: 1e-6, tonne: 1000, lb: .45359237, oz: .028349523125 },
  Temperature: { '°C': 1, '°F': 1, K: 1 },
  Speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: .44704, knot: 1852 / 3600 },
  Pressure: { Pa: 1, kPa: 1000, bar: 1e5, atm: 101325, psi: 6894.757293, mmHg: 133.322387415 },
  Power: { W: 1, kW: 1000, MW: 1e6, 'hp (mechanical)': 745.69987158 },
  'Number System': { Binary: 2, Octal: 8, Decimal: 10, Hexadecimal: 16 }
};
let rates = load('rates', null);
const fill = (el, a) => el.replaceChildren(...a.map(x => new Option(x)));
function units() {
  const c = $('#cat').value, names = c === 'Currency' ? Object.keys(rates?.r || {}) : Object.keys(U[c]);
  fill($('#u1'), names); fill($('#u2'), names);
  if (c === 'Currency') { $('#u1').value = 'USD'; $('#u2').value = 'INR'; } else $('#u2').selectedIndex = 1;
  $('#from').inputMode = c === 'Number System' || c === 'Temperature' ? 'text' : 'decimal';
  $('#credit').hidden = c !== 'Currency';
  convert();
}
function convert() {
  const c = $('#cat').value, a = $('#u1').value, b = $('#u2').value, s = $('#from').value.trim();
  $('#note').textContent = c !== 'Currency' ? '' : !rates ? 'No saved rates yet. Connect to the internet once.' : `Rates updated ${new Date(rates.t).toLocaleString()}${!navigator.onLine || rates.failed ? ' (cached)' : ''}${Date.now() - rates.t > 1728e5 ? ' (stale)' : ''}`;
  let r = '';
  if (s && a) {
    if (c === 'Number System') {
      const base = U[c][a], digits = '0123456789abcdef'.slice(0, base);
      if ([...s.toLowerCase()].every(d => digits.includes(d))) r = [...s.toLowerCase()].reduce((n, d) => n * BigInt(base) + BigInt(digits.indexOf(d)), 0n).toString(U[c][b]).toUpperCase();
      else r = 'Invalid digit';
    } else if (!Number.isFinite(+s)) r = 'Invalid number';
    else if (c === 'Temperature') {
      const k = a === '°C' ? +s + 273.15 : a === '°F' ? (+s - 32) * 5 / 9 + 273.15 : +s;
      r = k < 0 ? 'Below absolute zero' : fmt(b === '°C' ? k - 273.15 : b === '°F' ? (k - 273.15) * 9 / 5 + 32 : k);
    } else r = fmt(c === 'Currency' ? s / rates.r[a] * rates.r[b] : s * U[c][a] / U[c][b]);
  }
  $('#to').value = r;
}
async function getRates() {
  try {
    const d = await (await fetch('https://open.er-api.com/v6/latest/USD')).json();
    if (d.result !== 'success') throw 0;
    rates = { r: d.rates, t: d.time_last_update_unix * 1000 }; save('rates', rates);
  } catch { if (rates) rates.failed = true; }
  if ($('#cat').value === 'Currency') { if ($('#u1').length) convert(); else units(); }
}
fill($('#cat'), Object.keys(U)); $('#cat').value = 'Length';
$('#cat').onchange = () => { units(); if ($('#cat').value === 'Currency') getRates(); };
$('#from').oninput = $('#u1').onchange = $('#u2').onchange = convert;
$('#swap').onclick = () => { const a = $('#u1').value; $('#u1').value = $('#u2').value; $('#u2').value = a; convert(); };
$('#clear').onclick = () => { $('#from').value = ''; convert(); };

for (const k of ['light', 'vib', 'snd']) { $('#' + k).checked = cfg[k]; $('#' + k).onchange = e => { cfg[k] = e.target.checked; save('cfg', cfg); theme(); }; }
$('#prec').value = cfg.prec; $('#prec').onchange = e => { cfg.prec = e.target.value; save('cfg', cfg); };
function theme() { document.documentElement.classList.toggle('light', cfg.light); $('meta[name=theme-color]').content = cfg.light ? '#e9ebf1' : '#101218'; }
$('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
let prompt_;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt_ = e; });
$('#install').onclick = async () => { if (prompt_) { await prompt_.prompt(); prompt_ = null; } else $('#help').hidden = false; };

if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('service-worker.js').then(reg => {
    const offer = w => { $('#update').hidden = false; $('#reload').onclick = () => w.postMessage('skip'); };
    if (reg.waiting) offer(reg.waiting);
    reg.onupdatefound = () => { const w = reg.installing; w.onstatechange = () => { if (w.state === 'installed' && had) offer(w); }; };
  });
  let reloaded; navigator.serviceWorker.oncontrollerchange = () => { if (had && !reloaded) { reloaded = true; location.reload(); } };
}
theme(); units(); show(); tab(location.hash === '#converter' ? 'conv' : 'calc');
