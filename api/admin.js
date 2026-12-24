const { ready, makeCode, json, body, same, wait } = require('../lib/auth');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, {});
  const pass = process.env.ADMIN_PASSWORD || '';
  if (!ready() || pass.length < 12) return json(res, 503, { error: 'setup' });
  const { password, name } = await body(req);
  if (!password || !same(password, pass)) { await wait(1200); return json(res, 401, { error: 'password' }); }
  const n = String(name || '').replace(/\s+/g, ' ').trim();
  if (!n || Buffer.byteLength(n) > 100) return json(res, 400, { error: 'name' });
  json(res, 200, { name: n, code: makeCode(n) });
};
