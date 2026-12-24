// Access codes carry the buyer's name plus a signature, so no database is needed.
const crypto = require('crypto');
const A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const secret = () => process.env.BOOK_SECRET || '';
const ready = () => secret().length >= 24;

function enc(buf) {
  let bits = 0, v = 0, o = '';
  for (const b of buf) { v = (v << 8) | b; bits += 8; while (bits >= 5) { o += A[(v >>> (bits -= 5)) & 31]; } v &= (1 << bits) - 1; }
  if (bits) o += A[(v << (5 - bits)) & 31];
  return o;
}
function dec(s) {
  let bits = 0, v = 0; const o = [];
  for (const c of s) { v = (v << 5) | A.indexOf(c); bits += 5; if (bits >= 8) { o.push((v >>> (bits -= 8)) & 255); } v &= (1 << bits) - 1; }
  return Buffer.from(o);
}
const sign = (kind, x) => crypto.createHmac('sha256', secret()).update(kind + ':' + x).digest();
const clean = c => String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
const same = (a, b) => { const h = x => crypto.createHash('sha256').update(String(x)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };

function makeCode(name) {
  const body = enc(Buffer.from(name, 'utf8'));
  return (body + enc(sign('code', body)).slice(0, 12)).match(/.{1,5}/g).join('-');
}
// Returns the buyer's name, or null when the code is wrong or blocked.
function readCode(code) {
  const c = clean(code);
  if (!ready() || c.length < 14 || c.length > 220) return null;
  const body = c.slice(0, -12);
  if (!same(enc(sign('code', body)).slice(0, 12), c.slice(-12))) return null;
  const blocked = (process.env.BLOCKED_CODES || '').split(/[\s,;]+/).filter(Boolean).map(clean);
  return blocked.includes(c) ? null : dec(body).toString('utf8');
}
function setCookie(res, code, age) {
  const secure = process.env.VERCEL ? '; Secure' : '';
  res.setHeader('Set-Cookie', `book=${clean(code)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure}`);
}
function reader(req) {
  const m = /(?:^|;\s*)book=([0-9A-Z]+)/.exec(req.headers.cookie || '');
  return m ? readCode(m[1]) : null;
}
function json(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}
async function body(req) {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) return {};
  try {
    if (req.body !== undefined) return (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {};
    let s = '';
    for await (const c of req) { s += c; if (s.length > 5000) return {}; }
    return JSON.parse(s) || {};
  } catch { return {}; }
}
const wait = ms => new Promise(r => setTimeout(r, ms));
module.exports = { ready, makeCode, readCode, setCookie, reader, json, body, same, wait };
