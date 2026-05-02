/* eslint-disable no-console */
/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('fs');
const path = require('path');

// Get the environment argument, defaulting to "development"
const env = process.env.BUILD_ENV || 'dev'; // Options: development, stg, production

// Define the corresponding environment file
const envFile = `.env.${env}`;
const targetFile = path.join(__dirname, '.env');

const requiredEnvVars = ['VITE_API_BASE_URL', 'VITE_X_BLOCKS_KEY', 'VITE_PROJECT_SLUG'];

// Check if the environment file exists
if (!fs.existsSync(envFile)) {
  const hasInjectedEnv = requiredEnvVars.every((key) => Boolean(process.env[key]));

  if (hasInjectedEnv) {
    console.log(`⚠️ ${envFile} does not exist. Using injected environment variables instead.`);
    process.exit(0);
  }

  console.error(`❌ Error: ${envFile} does not exist and required environment variables were not injected.`);
  process.exit(1);
}

// Copy the correct environment file to `.env`
fs.copyFileSync(envFile, targetFile);
console.log(`✅ Successfully set environment: ${envFile} → .env`);
