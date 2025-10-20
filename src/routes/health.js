const fs = require('fs');
const {
  REQUIRED_VARS,
  getMissingRequiredEnvVars
} = require('../config/env');

const startedAt = new Date();

function buildHealthRoute({ envPath, hasEnvFile } = {}) {
  return async function healthHandler() {
    const missing = getMissingRequiredEnvVars();
    const healthy = missing.length === 0;
    const backendPort = process.env.PORT || 5000;

    const missingSummary = missing.join(', ');
    const envFilePresent = typeof envPath === 'string' ? fs.existsSync(envPath) : Boolean(hasEnvFile);

    return {
      status: healthy ? 200 : 503,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(
        {
          status: healthy ? 'ok' : 'degraded',
          message: healthy
            ? 'Backend is reachable and all required environment variables are configured.'
            : missing.length === 1
            ? `Backend is reachable but missing environment variable: ${missingSummary}`
            : `Backend is reachable but missing environment variables: ${missingSummary}`,
          uptime: process.uptime(),
          startedAt: startedAt.toISOString(),
          environment: {
            backendUrl: `http://localhost:${backendPort}`,
            required: REQUIRED_VARS,
            missing,
            envFile: {
              path: envPath || null,
              present: envFilePresent
            }
          }
        },
        null,
        2
      )
    };
  };
}

module.exports = { buildHealthRoute };
