const { body, param, query, checkExact } = require('express-validator');

const maxId = 2147483647;
const codeParam = [
  param('code')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('the join code must be six digits'),
];

const createRules = [
  body('set_id')
    .exists().withMessage('set_id is required')
    .bail()
    .isInt({ min: 1, max: maxId }).withMessage('set_id must be a positive whole number')
    .toInt(),
];

const statusRules = [
  ...codeParam,
  body().custom((value) =>
    Boolean(value && ((value.status !== undefined) !== (value.current_position !== undefined)))
  ).withMessage('send exactly one of status or current_position'),
  body('status').optional().isString().bail()
    .isIn(['playing', 'ended']).withMessage('status must be playing or ended'),
  body('current_position').optional()
    .custom((value) => Number.isInteger(value) && value >= 1 && value <= maxId)
    .withMessage('current_position must be a positive whole number'),
];

const answerRules = [
  ...codeParam,
  checkExact([
    body('question_id').custom((value) => Number.isInteger(value) && value >= 1 && value <= maxId)
      .withMessage('question_id must be a positive whole number'),
    body('choice_id').custom((value) => Number.isInteger(value) && value >= 0 && value <= 3)
      .withMessage('choice_id must be a whole number from 0 to 3'),
  ], { locations: ['body'], message: 'send only question_id and choice_id' }),
];

const leaderboardRules = [
  ...codeParam,
  query('limit').optional().isString().bail()
    .isInt({ min: 1, max: 50 }).withMessage('limit must be 1 to 50')
    .toInt(),
];

module.exports = { codeParam, createRules, statusRules, answerRules, leaderboardRules };
