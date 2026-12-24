const fs = require('fs'), path = require('path');
const { reader, json } = require('../lib/auth');
module.exports = (req, res) => {
  if (!reader(req)) return json(res, 401, {});
  const data = fs.readFileSync(path.join(process.cwd(), 'private', 'audio', 'u01-l01.mp3'));
  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  // iPhones ask for sound in pieces, so ranges must be answered.
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m && (m[1] || m[2])) {
    const last = data.length - 1;
    const a = m[1] ? +m[1] : Math.max(0, data.length - +m[2]);
    const b = m[1] && m[2] ? Math.min(+m[2], last) : last;
    if (a > b) { res.statusCode = 416; res.setHeader('Content-Range', `bytes */${data.length}`); return res.end(); }
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${a}-${b}/${data.length}`);
    res.setHeader('Content-Length', b - a + 1);
    return res.end(data.subarray(a, b + 1));
  }
  res.setHeader('Content-Length', data.length);
  res.end(data);
};
