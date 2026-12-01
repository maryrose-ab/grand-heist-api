const { GameSession, QuestionSet } = require('../models');

// Session mutations and answers use the same row lock.
function findByCode(code, transaction) {
  return GameSession.findOne({
    where: { join_code: code },
    include: [{ model: QuestionSet, as: 'questionSet', attributes: ['set_id', 'host_id'] }],
    ...(transaction ? {
      transaction,
      lock: { level: transaction.LOCK.UPDATE, of: GameSession },
    } : {}),
  });
}

function create(data) {
  return GameSession.create(data);
}

function update(session, changes, transaction) {
  return session.update(changes, { transaction });
}

module.exports = { findByCode, create, update };
