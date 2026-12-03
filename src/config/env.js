// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const databaseUrl = process.env.DATABASE_URL?.trim();
if (nodeEnv === 'test' && databaseUrl) {
  throw new Error('Unset DATABASE_URL for tests. The tests require a separate DB_NAME_test database.');
}
const required = ['HUB_API_KEY', 'JWT_SECRET', 'CORS_ORIGINS'];
if (!databaseUrl) {
  required.push('DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD');
}
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

const databaseName = nodeEnv === 'test' ? process.env.DB_NAME + '_test' : process.env.DB_NAME;
if (nodeEnv === 'test' && Buffer.byteLength(databaseName, 'utf8') > 63) {
  throw new Error('The test database name exceeds PostgreSQL’s 63-byte limit.');
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  bcryptRounds: 10,
  corsOrigins: process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
  databaseUrl,
  dbSsl: process.env.DB_SSL === 'true',
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    name: databaseName,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
};
