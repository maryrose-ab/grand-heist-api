const crypto = require('crypto');
const { sequelize } = require('../models');
const gameplay = require('../repositories/gameplay.repository');
const sessionRepository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');

// What each status may become.
const ALLOWED_CHANGES = {
  waiting: ['playing', 'ended'],
  playing: ['ended'],
  ended: [],
};

async function findOrFail(code, transaction) {
  const session = await sessionRepository.findByCode(code, transaction);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', `No game has the code ${code}.`);
  }
  return session;
}

function isOwner(hostId, user) {
  return hostId === user.user_id || user.role === 'ADMIN';
}

// 6 digits, never starting with 0 (matches the DB check constraint)
async function generateUniqueCode() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = String(crypto.randomInt(100000, 1000000));
    // eslint-disable-next-line no-await-in-loop
    if (!(await sessionRepository.findByCode(code))) return code;
  }
  throw conflict('JOIN_CODE_TAKEN', 'Could not make a free join code. Try again.');
}

// Rule: only the owner of the question set may start a game with it.
async function create({ set_id }, user) {
  const questionSet = await questionSetRepository.findById(set_id);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${set_id}.`);
  }
  if (!isOwner(questionSet.host_id, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  const joinCode = await generateUniqueCode();
  return sessionRepository.create({ set_id, join_code: joinCode, status: 'waiting' });
}

async function get(code) {
  return findOrFail(code);
}

function changeStatus(code, { status, current_position }, user) {
  return sequelize.transaction(async (transaction) => {
    const session = await findOrFail(code, transaction);
    if (!isOwner(session.questionSet.host_id, user)) {
      throw forbidden('This game belongs to another host.');
    }
    if (session.status === 'ended') {
      throw conflict('SESSION_ENDED', 'This game has already ended.');
    }

    const changes = status
      ? await statusChanges(session, status, transaction)
      : await advanceQuestion(session, current_position, transaction);

    return sessionRepository.update(session, changes, transaction);
  });
}

async function statusChanges(session, status, transaction) {
  if (!ALLOWED_CHANGES[session.status].includes(status)) {
    throw conflict('INVALID_STATUS_CHANGE', `A game that is ${session.status} cannot become ${status}.`);
  }
  if (status === 'ended') return { status, ended_at: new Date() };

  if (!(await gameplay.findQuestion(session.set_id, 1, transaction))) {
    throw conflict('NO_QUESTIONS', 'Add at least one question before starting this game.');
  }
  const now = new Date();
  return { status, started_at: now, current_position: 1, question_started_at: now };
}

async function advanceQuestion(session, position, transaction) {
  if (session.status !== 'playing') {
    throw conflict('SESSION_NOT_PLAYING', 'Start this game before advancing its questions.');
  }
  const nextPosition = session.current_position + 1;
  if (position !== nextPosition) {
    throw conflict('NOT_NEXT_QUESTION', 'Advance exactly one question at a time.');
  }
  if (!(await gameplay.findQuestion(session.set_id, nextPosition, transaction))) {
    throw conflict('NO_MORE_QUESTIONS', 'This was the last question in the game.');
  }
  return { current_position: nextPosition, question_started_at: new Date() };
}

module.exports = { findOrFail, isOwner, create, get, changeStatus };
