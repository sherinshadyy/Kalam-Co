const { ready, reader, json } = require('../lib/auth');
module.exports = (req, res) => {
  const name = reader(req);
  json(res, name ? 200 : 401, { name, ready: ready() });
};
