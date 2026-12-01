const { body, param } = require('express-validator');

const roleRules = [
  param('id')
    .isInt({ min: 1, max: 2147483647 }).withMessage('id must be a positive 32-bit integer')
    .bail()
    .toInt(),
  body('role')
    .isString().withMessage('role must be text')
    .bail()
    .isIn(['PLAYER', 'HOST', 'ADMIN']).withMessage('role must be PLAYER, HOST, or ADMIN'),
];

module.exports = { roleRules };
