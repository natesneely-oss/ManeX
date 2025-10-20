const http = require('http');
const path = require('path');
const fs = require('fs');

const FRONTEND_PORT = Number(process.env.FRONTEND_PORT) || 4173;
const BACKEND_PORT = Number(process.env.PORT) || 5000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function serveFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(err.code === 'ENOENT' ? 404 : 500, {
        'Content-Type': 'text/plain; charset=utf-8'
      });
      res.end(err.code === 'ENOENT' ? 'Not found' : 'Internal server error');
      return;
    }

    const ext = path.extname(filePath);
    const type = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': type });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = req.url === '/' ? '/index.html' : req.url;

  if (url === '/env.js') {
    const backendUrl =
      process.env.FRONTEND_BACKEND_URL || `http://localhost:${BACKEND_PORT}`;
    const body = `window.env = Object.assign({}, window.env, { VITE_BACKEND_URL: ${JSON.stringify(backendUrl)} });`;

    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
    res.end(body);
    return;
  }

  const filePath = path.join(PUBLIC_DIR, url);
  serveFile(res, filePath);
});

server.listen(FRONTEND_PORT, () => {
  console.log(`ManeX frontend available at http://localhost:${FRONTEND_PORT}`);
});
