const { Router } = require('express');
const auth = require('../controllers/auth.controller');
const currentUser = require('../middlewares/current-user');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const { registerRules, loginRules } = require('../validators/auth.validator');

const router = Router();
router.post('/register', registerRules, validate, auth.register);
router.post('/login', loginRules, validate, auth.login);
router.get('/me', currentUser, requireUser(), auth.me);

module.exports = router;
