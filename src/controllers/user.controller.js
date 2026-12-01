const { matchedData } = require('express-validator');
const users = require('../services/user.service');

function toJson(user) {
  const { user_id, school_id, username, full_name, email, role } = user;
  return { user_id, school_id, username, full_name, email, role };
}

async function list(req, res) {
  const accounts = await users.list();
  res.status(200).json({ users: accounts.map(toJson) });
}

async function changeRole(req, res) {
  const { id, role } = matchedData(req);
  const account = await users.changeRole(id, role, req.user.user_id);
  res.status(200).json({ user: toJson(account) });
}

module.exports = { list, changeRole, toJson };
