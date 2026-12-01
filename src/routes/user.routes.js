const { Router } = require('express');
const users = require('../controllers/user.controller');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const { roleRules } = require('../validators/user.validator');

const router = Router();
router.use(requireUser('ADMIN'));
router.get('/', users.list);
router.patch('/:id/role', roleRules, validate, users.changeRole);

module.exports = router;
