'use strict';
const {createServer} = require('node:http');
const {readFile} = require('node:fs/promises');
const {join} = require('node:path');

// Only the dashboard and the synthetic sample belong on the local web server.
const files = new Map([
  ['index.html', 'text/html'],
  ['style.css', 'text/css'],
  ['model.js', 'text/javascript'],
  ['demo.js', 'text/javascript'],
  ['app.js', 'text/javascript'],
  ['examples/demo.csv', 'text/csv']
]);

function dashboard() {
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (!['GET', 'HEAD'].includes(req.method)) {
      return res.writeHead(405, {Allow: 'GET, HEAD'}).end();
    }
    const route = req.url.split('?')[0];
    const file = route === '/' ? 'index.html' : route.slice(1);
    if (!files.has(file)) return res.writeHead(404).end();
    try {
      const content = await readFile(join(__dirname, file));
      res.writeHead(200, {
        'Content-Type': files.get(file) + '; charset=utf-8',
        'Content-Length': content.length
      }).end(content);
    } catch {
      res.writeHead(500).end('Missing dashboard file. Extract the full project and retry.');
    }
  });
}

if (require.main === module) {
  const server = dashboard();
  const port = Number(process.env.PORT || 4173);
  server.on('error', err => {
    if (err.code === 'EADDRINUSE' && port !== 0 && !server.retried) {
      server.retried = true;
      server.listen(0, '127.0.0.1');
      return;
    }
    console.error(err.message);
    process.exitCode = 1;
  });
  server.on('listening', () => console.log('Open http://127.0.0.1:' + server.address().port + '/  (Ctrl+C to stop)'));
  server.listen(port, '127.0.0.1');
}
module.exports = dashboard;
