const { matchedData } = require('express-validator');
const gameplay = require('../services/gameplay.service');

async function getQuestion(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { question, startedAt } = await gameplay.getQuestion(code, req.user);
  res.status(200).json({
    question_id: question.question_id,
    position: question.position,
    question_text: question.question_text,
    question_type: question.question_type,
    question_started_at: startedAt,
    time_limit_sec: question.time_limit_sec,
    choices: question.choices.map(({ choice_index, choice_text }) => ({
      choice_id: choice_index,
      choice_text,
    })),
  });
}

async function answer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const saved = await gameplay.answer(code, req.user, data);
  res.status(201).json(saved);
}

async function leaderboard(req, res) {
  const { code, limit = 10 } = matchedData(req);
  const rankings = await gameplay.leaderboard(code, limit);
  res.status(200).json({ code, leaderboard: rankings });
}

module.exports = { getQuestion, answer, leaderboard };
