const { matchedData } = require('express-validator');
const sessionService = require('../services/session.service');

function toJson(session) {
  return {
    code: session.join_code,
    set_id: session.set_id,
    status: session.status,
    current_position: session.current_position,
    question_started_at: session.question_started_at,
    started_at: session.started_at,
    ended_at: session.ended_at,
  };
}

async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const session = await sessionService.create(data, req.user);
  res.status(201).json(toJson(session));
}

async function get(req, res) {
  const { code } = matchedData(req);
  const session = await sessionService.get(code);
  res.status(200).json(toJson(session));
}

async function changeStatus(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { status, current_position } = matchedData(req, { locations: ['body'] });
  const session = await sessionService.changeStatus(code, { status, current_position }, req.user);
  res.status(200).json(toJson(session));
}

module.exports = { create, get, changeStatus };