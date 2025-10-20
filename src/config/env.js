const fs = require('fs');
const path = require('path');

const REQUIRED_VARS = [
  'YOUTUBE_CLIENT_ID',
  'YOUTUBE_CLIENT_SECRET',
  'TIKTOK_CLIENT_KEY',
  'RUNWAYML_API_KEY',
  'STORAGE_BUCKET'
];

const envPath = path.resolve(__dirname, '../../.env');

function parseEnv(content) {
  return content
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith('#'))
    .reduce((acc, line) => {
      const idx = line.indexOf('=');
      if (idx === -1) {
        return acc;
      }
      const key = line.slice(0, idx).trim();
      const value = line.slice(idx + 1).trim();
      if (key) {
        acc[key] = value;
      }
      return acc;
    }, {});
}

function getMissingRequiredEnvVars() {
  return REQUIRED_VARS.filter((key) => {
    const value = process.env[key];
    return typeof value === 'undefined' || value === '';
  });
}

function loadEnvironment() {
  let parsed = {};
  const hasEnvFile = fs.existsSync(envPath);

  if (hasEnvFile) {
    const raw = fs.readFileSync(envPath, 'utf-8');
    parsed = parseEnv(raw);
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof process.env[key] === 'undefined') {
        process.env[key] = value;
      }
    }
  }

  const missing = getMissingRequiredEnvVars();

  return {
    envPath,
    parsed,
    missing,
    hasEnvFile
  };
}

module.exports = {
  REQUIRED_VARS,
  loadEnvironment,
  getMissingRequiredEnvVars
};
