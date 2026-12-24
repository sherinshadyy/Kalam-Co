const { ready, readCode, setCookie, json, body, wait } = require('../lib/auth');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, {});
  if (!ready()) return json(res, 503, { error: 'setup' });
  const { code } = await body(req);
  const name = readCode(code);
  if (!name) { await wait(700); return json(res, 401, { error: 'code' }); }
  setCookie(res, code, 60 * 60 * 24 * 60);
  json(res, 200, { name });
};
