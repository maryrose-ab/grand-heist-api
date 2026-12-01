const { QueryTypes } = require('sequelize');
const { sequelize, Answer, Question, QuestionChoice } = require('../models');

function findQuestion(setId, position, transaction) {
  return Question.findOne({
    where: { set_id: setId, position },
    include: [{
      model: QuestionChoice, as: 'choices', attributes: ['choice_index', 'choice_text'],
    }],
    order: [[{ model: QuestionChoice, as: 'choices' }, 'choice_index', 'ASC']],
    transaction,
  });
}

function recordAnswer(fields, transaction) {
  return Answer.create(fields, { transaction });
}

async function addScore(player, points, transaction) {
  if (points > 0) {
    await player.increment('final_score', { by: points, transaction });
    await player.reload({ transaction });
  }
  return player.final_score;
}

function getRankings(sessionId, limit) {
  return sequelize.query(`
    SELECT player_id, nickname, final_score AS score,
           RANK() OVER (ORDER BY final_score DESC)::integer AS rank
    FROM players
    WHERE session_id = :sessionId
    ORDER BY final_score DESC, player_id ASC
    LIMIT :limit
  `, { replacements: { sessionId, limit }, type: QueryTypes.SELECT });
}

module.exports = { findQuestion, recordAnswer, addScore, getRankings };
