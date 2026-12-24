// Runs the site on your own computer: npm run dev
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'); process.chdir(root);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const heads = require('../vercel.json').headers[0].headers;
http.createServer((req, res) => {
  heads.forEach(h => res.setHeader(h.key, h.value));
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const api = /^\/api\/([a-z]+)$/.exec(p);
  if (api && fs.existsSync(`api/${api[1]}.js`)) return require(`../api/${api[1]}.js`)(req, res);
  let f = path.join(root, 'public', path.normalize(p === '/' ? '/index.html' : p));
  if (!path.extname(f)) f += '.html';
  if (!f.startsWith(path.join(root, 'public')) || !fs.existsSync(f)) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log('Open http://localhost:' + (process.env.PORT || 3000)));
