const { body } = require('express-validator');

const schoolId = () =>
  body('school_id')
    .isString().withMessage('school_id must be text')
    .bail()
    .trim()
    .notEmpty().withMessage('school_id is required');

const password = () =>
  body('password')
    .isString().withMessage('password must be text')
    .bail()
    .notEmpty().withMessage('password is required');

const registerRules = [
  schoolId()
    .bail()
    .matches(/^\d{4}-\d{4}$/).withMessage('school_id must use YYYY-NNNN format'),
  body('full_name')
    .isString().withMessage('full_name must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 80 }).withMessage('full_name must be 1 to 80 characters')
    .bail()
    .custom((value) => !value.includes('\0')).withMessage('full_name contains an invalid character'),
  body('email')
    .isString().withMessage('email must be text')
    .bail()
    .trim()
    .isLength({ max: 120 }).withMessage('email must be at most 120 characters')
    .bail()
    .isEmail().withMessage('email must be a valid address')
    .customSanitizer((value) => value.toLowerCase()),
  password()
    .bail()
    .isLength({ min: 8, max: 72 }).withMessage('password must be 8 to 72 characters')
    .bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('password must be at most 72 bytes')
    .bail()
    .matches(/\p{L}/u).withMessage('password must include a letter')
    .matches(/[0-9]/).withMessage('password must include a number'),
];

const loginRules = [
  schoolId().bail().custom((value) => !value.includes('\0'))
    .withMessage('school_id contains an invalid character'),
  password(),
];

module.exports = { registerRules, loginRules };
