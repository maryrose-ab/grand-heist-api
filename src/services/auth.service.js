const env = require('../config/env');
const users = require('../repositories/user.repository');
const password = require('../security/password');
const tokens = require('../security/token');
const { unauthorized } = require('../errors/app-error');

async function register({ school_id, full_name, email, password: plainPassword }) {
  const password_hash = await password.hash(plainPassword);
  return users.create({ school_id, full_name, email, password_hash, role: 'PLAYER' });
}

async function login({ school_id, password: plainPassword }) {
  const user = await users.findForLogin(school_id);
  const ok = await password.matches(plainPassword, user?.password_hash);
  if (!ok) {
    throw unauthorized('School ID or password is incorrect.', 'INVALID_CREDENTIALS');
  }

  return { token: tokens.issue(user), expiresIn: env.jwt.expiresIn, user };
}

module.exports = { register, login };
