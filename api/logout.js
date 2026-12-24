const { setCookie, json } = require('../lib/auth');
module.exports = (req, res) => {
  if (req.method !== 'POST') return json(res, 405, {});
  setCookie(res, '', 0);
  json(res, 200, {});
};
