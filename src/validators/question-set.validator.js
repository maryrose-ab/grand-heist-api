const { body, param, query } = require('express-validator');
const { pageRules, sortRules } = require('./list.validator');

function searchRules(sortColumns, maxLength) {
  return [
    ...pageRules,
    ...sortRules(sortColumns),
    query('q').optional().isString().withMessage('q must be text').bail().trim()
      .isLength({ max: maxLength }).withMessage(`q must be at most ${maxLength} characters`)
      .custom((value) => !value.includes('\0')).withMessage('q contains an invalid character'),
  ];
}

const listRules = searchRules(['set_id', 'title', 'created_at'], 80);
const listQuestionsRules = searchRules(['position', 'question_id', 'question_text'], 500);

const title = () =>
  body('title').isString().withMessage('title must be text').bail().trim()
    .isLength({ min: 3, max: 80 }).withMessage('title must be 3 to 80 characters long')
    .custom((value) => !value.includes('\0')).withMessage('title contains an invalid character');

const positiveId = (key) =>
  param(key).isInt({ min: 1, max: 2147483647 }).withMessage(key + ' must be a positive integer')
    .bail().toInt();

const idParam = [positiveId('id')];
const questionParams = [...idParam, positiveId('questionId')];
const createRules = [title()];
const updateRules = [...idParam, title()];
const getRules = [
  ...idParam,
  query('include').optional().isString().bail().equals('questions')
    .withMessage('include must be questions'),
];

function questionFields(partial) {
  const text = body('question_text').isString().bail().trim()
    .isLength({ min: 1, max: 500 }).withMessage('question_text must be 1 to 500 characters')
    .custom((value) => !value.includes('\0')).withMessage('question_text contains an invalid character');
  const type = body('question_type').isString().bail()
    .isIn(['MULTIPLE_CHOICE', 'TRUE_FALSE']).withMessage('question_type must be MULTIPLE_CHOICE or TRUE_FALSE');
  const choices = body('choices').isArray({ min: 2, max: 4 })
    .withMessage('choices must contain two to four entries').bail().custom((value) =>
      value.every((choice) => {
        if (!choice || typeof choice.choice_text !== 'string' || typeof choice.is_correct !== 'boolean') {
          return false;
        }
        const text = choice.choice_text.trim();
        return text.length > 0 && Array.from(text).length <= 120 && !text.includes('\0');
      })
    ).withMessage('each choice needs choice_text of 1 to 120 characters and a boolean is_correct');
  const duration = body('time_limit_sec').optional()
    .custom((value) => Number.isInteger(value) && value >= 1 && value <= 32767)
    .withMessage('time_limit_sec must be an integer from 1 to 32767');
  return [text, type, choices].map((rule) => partial ? rule.optional() : rule).concat(duration);
}

module.exports = {
  listRules, listQuestionsRules, getRules, idParam, createRules, updateRules, questionParams,
  createQuestionRules: [...idParam, ...questionFields(false)],
  updateQuestionRules: [...questionParams, ...questionFields(true)],
};
