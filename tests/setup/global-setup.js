const { execFileSync } = require('node:child_process');
const path = require('node:path');

module.exports = async () => {
  process.env.NODE_ENV = 'test';
  const env = require('../../src/config/env');
  const db = require('../../src/config/database').test;
  if (env.databaseUrl || db.database !== process.env.DB_NAME + '_test') {
    throw new Error('Refusing to reset a database other than DB_NAME_test.');
  }

  const cli = require.resolve('sequelize-cli/lib/sequelize');
  const run = (file, ...args) => {
    try {
      return execFileSync(process.execPath, [file, ...args], {
        cwd: path.resolve(__dirname, '../..'),
        env: process.env,
        encoding: 'utf8',
        stdio: 'pipe',
      });
    } catch (error) {
      const output = String(error.stderr || '') + String(error.stdout || '');
      if (args[0] === 'db:create' && /already exists/i.test(output)) return;
      throw new Error('Test database setup failed: ' + (output.trim() || error.message));
    }
  };

  run(cli, 'db:create');
  run(path.resolve(__dirname, '../../scripts/db-wipe.js'));
  run(cli, 'db:migrate');
  run(cli, 'db:seed:all');
};
