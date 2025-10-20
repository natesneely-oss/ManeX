const { loadEnvironment, REQUIRED_VARS } = require('../src/config/env');

function main() {
  const { envPath, missing, hasEnvFile } = loadEnvironment();

  if (!hasEnvFile) {
    console.warn(`No .env file found at ${envPath}. Environment variables will need to be provided manually.`);
  }

  if (missing.length > 0) {
    console.error('Missing required environment variables:', missing.join(', '));
    process.exitCode = 1;
    return;
  }

  console.log('Environment configuration looks good.');
  console.log('Required variables:', REQUIRED_VARS.join(', '));
}

if (require.main === module) {
  main();
}
