const { matchedData } = require('express-validator');
const auth = require('../services/auth.service');
const { toJson } = require('./user.controller');

async function register(req, res) {
  const user = await auth.register(matchedData(req, { locations: ['body'] }));
  res.status(201).json({ user: toJson(user) });
}

async function login(req, res) {
  const { token, expiresIn, user } = await auth.login(matchedData(req, { locations: ['body'] }));
  res.status(200).json({
    token,
    token_type: 'Bearer',
    expires_in: expiresIn,
    user: toJson(user),
  });
}

function me(req, res) {
  res.status(200).json({ user: toJson(req.account) });
}

module.exports = { register, login, me };
