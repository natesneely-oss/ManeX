#!/usr/bin/env node
'use strict';

const http = require('http');
const https = require('https');
const { spawn } = require('child_process');

const backendPort = Number(process.env.PORT) || 5000;
const frontendPort = Number(process.env.FRONTEND_PORT) || 4173;
const frontendUrl = `http://localhost:${frontendPort}`;
const backendBase = (process.env.FRONTEND_BACKEND_URL || `http://localhost:${backendPort}`).replace(/\/$/, '');
const backendHealthUrl = `${backendBase}/health`;

function requestUrl(url, timeoutMs = 3000) {
  const client = url.startsWith('https') ? https : http;

  return new Promise((resolve) => {
    const request = client.get(url, (response) => {
      const chunks = [];
      response.setEncoding('utf8');
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => {
        const body = chunks.join('');
        resolve({
          ok: response.statusCode >= 200 && response.statusCode < 300,
          reachable: true,
          statusCode: response.statusCode,
          body,
          headers: response.headers,
        });
      });
    });

    request.setTimeout(timeoutMs, () => {
      request.destroy(new Error(`Request timed out after ${timeoutMs}ms`));
    });

    request.on('error', (error) => {
      resolve({ ok: false, reachable: false, error });
    });
  });
}

function summarizeBackend(response) {
  if (!response || !response.reachable) {
    return null;
  }

  try {
    const payload = JSON.parse(response.body);
    const status = typeof payload.status === 'string' ? payload.status : null;
    const message = typeof payload.message === 'string' ? payload.message : null;
    const reportedUrl =
      payload && payload.environment && typeof payload.environment.backendUrl === 'string'
        ? payload.environment.backendUrl
        : null;
    const uptime = typeof payload.uptime === 'number' ? payload.uptime : null;

    return { status, message, reportedUrl, uptime };
  } catch (error) {
    return { status: null, message: null, reportedUrl: null, uptime: null, parseError: error };
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function tryOpenBrowser(url) {
  const skipOpen = process.env.VIEW_NO_OPEN === '1' || process.env.CI === 'true';
  if (skipOpen) {
    return { success: false, reason: 'Automatic browser launch skipped by environment configuration.' };
  }

  const platform = process.platform;
  let command;
  let args;

  if (platform === 'darwin') {
    command = 'open';
    args = [url];
  } else if (platform === 'win32') {
    command = 'cmd';
    args = ['/c', 'start', '""', url];
  } else {
    command = 'xdg-open';
    args = [url];
  }

  return new Promise((resolve) => {
    let resolved = false;

    try {
      const child = spawn(command, args, { stdio: 'ignore', detached: true });
      child.on('error', (error) => {
        if (!resolved) {
          resolved = true;
          resolve({ success: false, reason: error.message });
        }
      });
      child.unref();

      wait(250).then(() => {
        if (!resolved) {
          resolved = true;
          resolve({ success: true });
        }
      });
    } catch (error) {
      resolve({ success: false, reason: error.message });
    }
  });
}

(async () => {
  console.log('🔎  ManeX local preview helper');
  console.log('');
  console.log(`Frontend preview expected at:  ${frontendUrl}`);
  console.log(`Backend health endpoint:     ${backendHealthUrl}`);
  console.log('');

  const backendResponse = await requestUrl(backendHealthUrl);

  if (backendResponse.reachable) {
    const summary = summarizeBackend(backendResponse);
    const statusLine = backendResponse.ok
      ? '✅ Backend is responding.'
      : `⚠️  Backend responded with status code ${backendResponse.statusCode}.`;
    console.log(statusLine);
    if (summary) {
      if (summary.status) {
        console.log(`   Status: ${summary.status}`);
      }
      if (summary.message) {
        console.log(`   Message: ${summary.message}`);
      }
      if (summary.reportedUrl) {
        console.log(`   Reported URL: ${summary.reportedUrl}`);
      }
      if (typeof summary.uptime === 'number') {
        console.log(`   Uptime: ${summary.uptime.toFixed(2)}s`);
      }
      if (summary.parseError) {
        console.log(`   Note: Unable to parse JSON response (${summary.parseError.message}).`);
      }
    }
  } else {
    console.log('⚠️  Unable to reach the backend health endpoint.');
    if (backendResponse.error) {
      console.log(`   ${backendResponse.error.message}`);
    }
    console.log('   Make sure `npm run dev` is running in another terminal before retrying.');
  }

  const frontendResponse = await requestUrl(frontendUrl);

  if (frontendResponse.reachable) {
    if (frontendResponse.ok) {
      console.log('✅ Frontend preview responded with status code', frontendResponse.statusCode);
    } else {
      console.log(`⚠️  Frontend responded with status code ${frontendResponse.statusCode}.`);
    }
  } else {
    console.log('⚠️  Could not confirm the frontend preview is running yet.');
    if (frontendResponse.error) {
      console.log(`   ${frontendResponse.error.message}`);
    }
    console.log('   Start the dev servers with `npm run dev` if they are not already running.');
  }

  console.log('');
  const browserResult = await tryOpenBrowser(frontendUrl);
  if (browserResult.success) {
    console.log('🚀 Attempted to open the preview URL in your default browser.');
  } else {
    console.log('ℹ️  Copy the preview URL into your browser to view the app.');
    if (browserResult.reason) {
      console.log(`   (Automatic open skipped: ${browserResult.reason})`);
    }
  }

  console.log('');
  console.log('If the servers are not running yet, open a new terminal and run:');
  console.log('   npm run dev');
  console.log('Then re-run this command to verify connectivity.');
})();
