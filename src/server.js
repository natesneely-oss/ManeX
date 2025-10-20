const http = require('http');
const url = require('url');
const { loadEnvironment } = require('./config/env');
const { buildHealthRoute } = require('./routes/health');

const environmentState = loadEnvironment();
const { missing, envPath, hasEnvFile } = environmentState;

if (missing.length > 0) {
  console.warn(
    'Warning: The following environment variables are missing and some integrations may not function as expected:',
    missing.join(', ')
  );
} else if (!hasEnvFile) {
  console.warn(`No .env file detected at ${envPath}. Using process environment variables only.`);
}

const PORT = Number(process.env.PORT) || 5000;

const routes = new Map();
routes.set('GET /health', buildHealthRoute({ envPath, hasEnvFile }));

async function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const routeKey = `${req.method} ${parsedUrl.pathname}`;
  const handler = routes.get(routeKey);

  if (!handler) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'error',
      message: 'Route not found'
    }));
    return;
  }

  try {
    const result = await handler(req, res);
    res.writeHead(result.status || 200, result.headers || {});
    res.end(result.body || '');
  } catch (error) {
    console.error('Request handling failed', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'error',
      message: 'Internal server error'
    }));
  }
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  handleRequest(req, res);
});

server.listen(PORT, () => {
  console.log(`ManeX prototype server running on http://localhost:${PORT}`);
});
