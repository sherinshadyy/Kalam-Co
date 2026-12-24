const fs = require('fs'), path = require('path');
const { reader, json } = require('../lib/auth');
module.exports = (req, res) => {
  if (!reader(req)) return json(res, 401, {});
  const q = new URL(req.url, 'http://x').searchParams, n = q.get('n') || '';
  if (!/^\d{1,2}$/.test(n)) return json(res, 404, {});
  const file = path.join(process.cwd(), 'private', q.get('full') ? 'full' : 'pages', n.padStart(2, '0') + '.webp');
  let data;
  try { data = fs.readFileSync(file); } catch { return json(res, 404, {}); }
  res.setHeader('Content-Type', 'image/webp');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.end(data);
};
