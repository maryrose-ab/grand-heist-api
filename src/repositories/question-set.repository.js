const { Op } = require('sequelize');
const { QuestionSet, Question, QuestionChoice, GameSession } = require('../models');
const { toOffset } = require('../utils/paginate');

const choicesInclude = { model: QuestionChoice, as: 'choices' };
const questionsInclude = { model: Question, as: 'questions', include: [choicesInclude] };

function containsText(q) {
  // Search for literal text even when the query includes LIKE wildcard characters.
  return { [Op.iLike]: '%' + q.replace(/[\\%_]/g, (character) => '\\' + character) + '%' };
}

function findAllByHost(hostId, options) {
  const { q, sort = 'set_id', order = 'asc' } = options;
  return QuestionSet.findAndCountAll({
    where: { host_id: hostId, ...(q ? { title: containsText(q) } : {}) },
    order: sort === 'set_id' ? [[sort, order]] : [[sort, order], ['set_id', 'asc']],
    ...toOffset(options),
  });
}

function findById(id, { includeQuestions = false, transaction } = {}) {
  const options = transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {};
  if (includeQuestions) {
    options.include = [questionsInclude];
    options.order = [
      [{ model: Question, as: 'questions' }, 'position', 'asc'],
      [{ model: Question, as: 'questions' }, { model: QuestionChoice, as: 'choices' }, 'choice_index', 'asc'],
    ];
  }
  return QuestionSet.findByPk(id, options);
}

async function isUsedInGame(setId, transaction) {
  const session = await GameSession.findOne({
    where: { set_id: setId }, attributes: ['session_id'], transaction,
  });
  return Boolean(session);
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes, transaction) {
  return questionSet.update(changes, { transaction });
}

function remove(questionSet, transaction) {
  return questionSet.destroy({ transaction });
}

function listQuestions(setId, options) {
  const { q, sort = 'position', order = 'asc' } = options;
  return Question.findAndCountAll({
    where: { set_id: setId, ...(q ? { question_text: containsText(q) } : {}) },
    order: sort === 'position' ? [[sort, order]] : [[sort, order], ['position', 'asc']],
    include: [choicesInclude],
    distinct: true,
    ...toOffset(options),
  });
}

function findQuestion(setId, questionId, transaction) {
  return Question.findOne({
    where: { set_id: setId, question_id: questionId }, include: [choicesInclude], transaction,
  });
}

async function appendQuestion(setId, fields, choices, transaction) {
  const lastPosition = await Question.max('position', { where: { set_id: setId }, transaction });
  const question = await Question.create({
    ...fields, set_id: setId, position: (lastPosition || 0) + 1,
  }, { transaction });
  await writeChoices(question.question_id, choices, transaction);
  return findQuestion(setId, question.question_id, transaction);
}

function writeChoices(questionId, choices, transaction) {
  return QuestionChoice.bulkCreate(choices.map((choice, index) => ({
    question_id: questionId, choice_index: index, choice_text: choice.choice_text.trim(),
  })), { transaction });
}

async function updateQuestion(question, fields, choices, transaction) {
  await question.update(fields, { transaction });
  if (choices) {
    await QuestionChoice.destroy({ where: { question_id: question.question_id }, transaction });
    await writeChoices(question.question_id, choices, transaction);
  }
  return findQuestion(question.set_id, question.question_id, transaction);
}

async function removeQuestion(question, transaction) {
  const { set_id, position } = question;
  await question.destroy({ transaction });
  const following = await Question.findAll({
    where: { set_id, position: { [Op.gt]: position } },
    order: [['position', 'asc']],
    transaction,
  });
  // Updating in ascending order frees each next slot before moving into it.
  for (const entry of following) {
    await entry.update({ position: entry.position - 1 }, { transaction });
  }
}

module.exports = {
  findAllByHost, findById, isUsedInGame, create, update, remove,
  listQuestions, findQuestion, appendQuestion, updateQuestion, removeQuestion,
};
