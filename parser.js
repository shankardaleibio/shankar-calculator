// Safe recursive-descent parser. No eval().
function calculate(src, deg = true) {
  const re = /\s*(\d+(?:\.\d*)?(?:E[+-]?\d+)?|\.\d+|asin|acos|atan|sin|cos|tan|log|ln|[-+×÷*\/^!%()√πe])/y;
  const t = []; let m, i = 0;
  src = src.trim().replace(/−/g, '-');
  while (re.lastIndex < src.length) {
    const at = re.lastIndex;
    if (!(m = re.exec(src))) throw Error('Unknown symbol at position ' + (at + 1));
    t.push(m[1]);
  }
  const eat = x => t[i] === x && ++i;
  const isNum = x => /^[\d.]/.test(x || '');
  const rad = x => deg ? x * Math.PI / 180 : x;
  const out = x => deg ? x * 180 / Math.PI : x;
  const snap = x => Math.abs(x) < 1e-12 ? 0 : x;
  const fns = {
    sin: x => snap(Math.sin(rad(x))), cos: x => snap(Math.cos(rad(x))),
    tan: x => { if (Math.abs(Math.cos(rad(x))) < 1e-12) throw Error('tan is undefined here'); return snap(Math.tan(rad(x))); },
    asin: x => out(Math.asin(x)), acos: x => out(Math.acos(x)), atan: x => out(Math.atan(x)),
    log: Math.log10, ln: Math.log, '√': Math.sqrt
  };
  let pct = false;
  function expr() {
    let v = term();
    while (t[i] === '+' || t[i] === '-') {
      const op = t[i++]; let r = term();
      if (pct) r *= v;            // 200 + 10% = 220
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }
  function term() {
    let v = unary(), only = pct;
    for (;;) {
      if (eat('×') || eat('*')) v *= unary();
      else if (eat('÷') || eat('/')) { const d = unary(); if (d === 0) throw Error('Cannot divide by zero'); v /= d; }
      else if (t[i] && (t[i] in fns || ['(', 'π', 'e'].includes(t[i]) || (isNum(t[i]) && !isNum(t[i - 1])))) v *= unary();
      else break;
      only = false;
    }
    pct = only; return v;
  }
  function unary() {
    if (eat('-')) return -unary();
    if (eat('+')) return unary();
    let v = postfix();
    if (eat('^')) { v = v ** unary(); pct = false; }
    return v;
  }
  function postfix() {
    let v = primary(), p = false;
    for (;;) {
      if (eat('!')) {
        if (v < 0 || v > 170 || !Number.isInteger(v)) throw Error('Factorial needs a whole number, 0 to 170');
        for (let k = v - 1; k > 1; k--) v *= k;
        v = v || 1;
      } else if (eat('%')) { v /= 100; p = true; }
      else break;
    }
    pct = p; return v;
  }
  function group() { const v = expr(); if (!eat(')') && i < t.length) throw Error('Check the brackets'); return v; }
  function primary() {
    const x = t[i++];
    if (isNum(x)) return Number(x);
    if (x === 'π') return Math.PI;
    if (x === 'e') return Math.E;
    if (x === '(') return group();
    if (x in fns) { if (!eat('(')) throw Error('Add ( after ' + x); return fns[x](group()); }
    throw Error('Incomplete expression');
  }
  const v = expr();
  if (i < t.length) throw Error('Check the expression');
  if (!Number.isFinite(v)) throw Error('Result is undefined or too large');
  return v;
}
if (typeof module !== 'undefined') module.exports = calculate;
