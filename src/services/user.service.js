const users = require('../repositories/user.repository');
const { conflict, notFound } = require('../errors/app-error');

function list() {
  return users.findAll();
}

async function changeRole(userId, role, actorId) {
  if (userId === actorId) {
    throw conflict('SELF_ROLE_CHANGE', 'You cannot change your own role.');
  }
  const user = await users.findById(userId);
  if (!user) {
    throw notFound('USER_NOT_FOUND', 'No account has that user ID.');
  }
  return users.update(user, { role });
}

module.exports = { list, changeRole };
