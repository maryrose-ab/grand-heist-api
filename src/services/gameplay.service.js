const { sequelize } = require('../models');
const gameplay = require('../repositories/gameplay.repository');
const players = require('../repositories/player.repository');
const { badRequest, conflict, forbidden } = require('../errors/app-error');
const sessions = require('./session.service');

const basePoints = 1000;

function pointsFor(question, isCorrect, elapsedMs) {
  const limitMs = question.time_limit_sec * 1000;
  if (!isCorrect || elapsedMs > limitMs) return 0;
  return Math.round(basePoints * (1 - elapsedMs / (2 * limitMs)));
}

function requirePlaying(session) {
  if (session.status !== 'playing') {
    throw conflict('SESSION_NOT_PLAYING', 'This game is not playing.');
  }
}

async function currentQuestion(session, transaction) {
  const question = await gameplay.findQuestion(session.set_id, session.current_position, transaction);
  if (!question || !session.question_started_at) {
    throw conflict('NO_CURRENT_QUESTION', 'This game does not have a current question.');
  }
  return question;
}

async function getQuestion(code, user) {
  const session = await sessions.findOrFail(code);
  requirePlaying(session);
  if (!sessions.isOwner(session.questionSet.host_id, user)) {
    const seat = await players.findSeat(session.session_id, user.user_id);
    if (!seat) throw forbidden('Join this game to view its current question.');
  }

  const question = await currentQuestion(session);
  return { question, startedAt: session.question_started_at };
}

function answer(code, user, { question_id, choice_id }) {
  const receivedAt = new Date();

  return sequelize.transaction(async (transaction) => {
    const session = await sessions.findOrFail(code, transaction);
    requirePlaying(session);

    const player = await players.findSeat(session.session_id, user.user_id, transaction);
    if (!player) throw forbidden('Join this game before answering.');

    const question = await currentQuestion(session, transaction);
    if (question.question_id !== question_id) {
      throw conflict('NOT_CURRENT_QUESTION', 'Answers are only accepted for the current question.');
    }
    if (!question.choices.some((choice) => choice.choice_index === choice_id)) {
      throw badRequest('INVALID_CHOICE', 'That choice does not belong to the current question.');
    }

    const elapsedMs = Math.max(0, receivedAt.getTime() - session.question_started_at.getTime());
    const isCorrect = choice_id === question.correct_index;
    const points = pointsFor(question, isCorrect, elapsedMs);
    const saved = await gameplay.recordAnswer({
      player_id: player.player_id,
      question_id,
      choice_index: choice_id,
      is_correct: isCorrect,
      submitted_at: receivedAt,
    }, transaction);
    const score = await gameplay.addScore(player, points, transaction);
    return { answer_id: saved.answer_id, question_id, points, score };
  });
}

async function leaderboard(code, limit) {
  const session = await sessions.findOrFail(code);
  return gameplay.getRankings(session.session_id, limit);
}

module.exports = { getQuestion, answer, leaderboard, pointsFor };
