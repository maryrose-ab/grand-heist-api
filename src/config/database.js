// Shared by the running API and sequelize-cli.
const env = require('./env');

function urlConnection(value) {
  try {
    const url = new URL(value);
    const database = decodeURIComponent(url.pathname.slice(1));
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !database) {
      throw new Error('Invalid PostgreSQL connection settings');
    }
    return {
      host: url.hostname.replace(/^\[|\]$/g, ''),
      port: Number(url.port || 5432),
      database,
      username: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      sslMode: url.searchParams.get('sslmode'),
    };
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL URL with a database name.');
  }
}

const { host, port, database, username, password, sslMode } = env.databaseUrl
  ? urlConnection(env.databaseUrl)
  : { host: env.db.host, port: env.db.port, database: env.db.name, username: env.db.user, password: env.db.password };
const ssl = env.dbSsl || ['require', 'verify-ca', 'verify-full'].includes(sslMode);

const settings = {
  username,
  password,
  database,
  host,
  port,
  dialect: 'postgres',
  ...(ssl ? { dialectOptions: { ssl: { rejectUnauthorized: true } } } : {}),
  logging: false,
  seederStorage: 'sequelize',
  pool: { max: 10, min: 0, idle: 10000 },
};

module.exports = {
  development: settings,
  test: settings,
  production: settings,
};
