// Shared rules for ?page and ?limit on every list endpoint.
const { query } = require('express-validator');

const pageRules = [
  query('page').optional().custom((value) => typeof value === 'string').bail()
    .isInt({ min: 1, max: 2147483647 }).withMessage('page must be a whole number from 1 to 2147483647').toInt(),
  query('limit').optional().custom((value) => typeof value === 'string').bail()
    .isInt({ min: 1, max: 50 }).withMessage('limit must be 1 to 50').toInt(),
];

// sort may only name a column on this list, so nobody can sort by password_hash
// or inject SQL through the URL.
function sortRules(columns) {
  return [
    query('sort').optional().isString().bail().isIn(columns).withMessage(`sort must be one of: ${columns.join(', ')}`),
    query('order').optional().isString().bail().isIn(['asc', 'desc']).withMessage('order must be asc or desc'),
  ];
}

module.exports = { pageRules, sortRules };
