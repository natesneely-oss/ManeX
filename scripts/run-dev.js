const { spawn } = require('child_process');
const net = require('net');

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = new Set();
let shuttingDown = false;

function logServerUrls() {
  const backendPort = process.env.PORT || 5000;
  const frontendPort = process.env.FRONTEND_PORT || 4173;
  const backendUrl = `http://localhost:${backendPort}`;
  const frontendUrl = `http://localhost:${frontendPort}`;
  const targetBackendUrl = process.env.FRONTEND_BACKEND_URL || backendUrl;

  console.log('Starting ManeX development servers...');
  console.log(`  Backend API:     ${backendUrl}`);
  console.log(`  Frontend preview: ${frontendUrl}`);
  console.log(`  Frontend targets: ${targetBackendUrl}`);
  console.log('Press Ctrl+C to stop both processes.');
  console.log('');
}

function shutdown(signal) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;

  if (signal) {
    console.log(`\nReceived ${signal}. Shutting down ManeX development servers...`);
  }

  for (const child of children) {
    if (!child.killed) {
      child.kill(signal || undefined);
    }
  }
}

function registerForShutdownSignals() {
  const handleSignal = (signal) => () => shutdown(signal);
  process.on('SIGINT', handleSignal('SIGINT'));
  process.on('SIGTERM', handleSignal('SIGTERM'));
  process.on('exit', () => shutdown());
}

function run(command, args, name) {
  const child = spawn(command, args, { stdio: 'inherit' });
  children.add(child);

  child.on('close', (code) => {
    children.delete(child);

    if (code !== 0 && !shuttingDown) {
      console.error(`${name} exited with code ${code}. Stopping remaining processes.`);
      process.exitCode = code ?? 1;
      shutdown();
      return;
    }

    if (children.size === 0 && shuttingDown) {
      process.exit(process.exitCode ?? 0);
    }
  });

  child.on('error', (error) => {
    console.error(`Failed to start ${name}:`, error);
    process.exitCode = 1;
    shutdown();
  });

  return child;
}

async function ensurePortAvailable(port, label) {
  if (!Number.isInteger(port)) {
    return;
  }

  await new Promise((resolve, reject) => {
    const tester = net
      .createServer()
      .once('error', (error) => {
        if (error.code === 'EADDRINUSE') {
          reject(
            new Error(
              `Port ${port} required for ${label} is already in use. ` +
                'Stop the process using it (for example, with "lsof -i:' +
                `${port}" followed by "kill -9 <PID>") and try again.`
            )
          );
        } else {
          reject(error);
        }
      })
      .once('listening', () => {
        tester.close(resolve);
      });

    tester.listen({ port, host: '0.0.0.0', exclusive: true });
  });
}

async function ensurePortsAvailable() {
  const backendPort = Number.parseInt(process.env.PORT ?? '5000', 10);
  const frontendPort = Number.parseInt(process.env.FRONTEND_PORT ?? '4173', 10);

  await ensurePortAvailable(backendPort, 'the backend API');
  await ensurePortAvailable(frontendPort, 'the frontend preview');
}

async function main() {
  logServerUrls();
  registerForShutdownSignals();

  try {
    await ensurePortsAvailable();
  } catch (error) {
    console.error(error.message || error);
    process.exitCode = 1;
    return;
  }

  run(npmCommand, ['run', 'dev:server'], 'backend');
  run(npmCommand, ['--prefix', 'frontend', 'run', 'dev'], 'frontend');

  process.stdin.resume();
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
