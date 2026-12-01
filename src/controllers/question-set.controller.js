const { matchedData } = require('express-validator');
const questionSets = require('../services/question-set.service');
const { envelope } = require('../utils/paginate');

function questionToJson(question) {
  const { question_id, position, question_text, question_type, time_limit_sec, correct_index } = question;
  const choices = [...question.choices].sort((a, b) => a.choice_index - b.choice_index)
    .map(({ choice_index, choice_text }) => ({
      choice_index, choice_text, is_correct: choice_index === correct_index,
    }));
  return { question_id, position, question_text, question_type, time_limit_sec, choices };
}

function toJson(set) {
  return {
    id: set.set_id,
    title: set.title,
    host_id: set.host_id,
    created_at: set.created_at,
    cover_url: set.cover_url,
    ...(set.questions ? { questions: set.questions.map(questionToJson) } : {}),
  };
}

async function list(req, res) {
  const options = matchedData(req, { locations: ['query'] });
  const { rows, count } = await questionSets.list(req.user, options);
  res.status(200).json(envelope(rows.map(toJson), count, options));
}

async function get(req, res) {
  const { id, include } = matchedData(req);
  const set = await questionSets.get(id, req.user, include === 'questions');
  res.status(200).json(toJson(set));
}

async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const set = await questionSets.create(data, req.user);
  res.status(201).json(toJson(set));
}

async function update(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const set = await questionSets.update(id, changes, req.user);
  res.status(200).json(toJson(set));
}

async function remove(req, res) {
  const { id } = matchedData(req);
  await questionSets.remove(id, req.user);
  res.status(204).end();
}

async function uploadCover(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const set = await questionSets.uploadCover(id, req.user, req.file);
  res.status(200).json(toJson(set));
}

async function listQuestions(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const options = matchedData(req, { locations: ['query'] });
  const { rows, count } = await questionSets.listQuestions(id, req.user, options);
  res.status(200).json(envelope(rows.map(questionToJson), count, options));
}

async function addQuestion(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionSets.addQuestion(id, req.user, data);
  res.status(201).json(questionToJson(question));
}

async function updateQuestion(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionSets.updateQuestion(id, questionId, req.user, data);
  res.status(200).json(questionToJson(question));
}

async function removeQuestion(req, res) {
  const { id, questionId } = matchedData(req);
  await questionSets.removeQuestion(id, questionId, req.user);
  res.status(204).end();
}

module.exports = {
  list, get, create, update, remove, uploadCover,
  listQuestions, addQuestion, updateQuestion, removeQuestion,
};
