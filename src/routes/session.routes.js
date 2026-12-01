const { Router } = require('express');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const rules = require('../validators/session.validator');
const controller = require('../controllers/session.controller');
const playerRules = require('../validators/player.validator');
const playerController = require('../controllers/player.controller');
const gameplay = require('../controllers/gameplay.controller');
const router = Router();

// Players are a part of a session, so their URLs sit under it.
router.post('/:code/players', requireUser(), playerRules.joinRules, validate, playerController.join);
router.get('/:code/players', rules.codeParam, validate, playerController.list);

router.post('/', requireUser('HOST', 'ADMIN'), rules.createRules, validate, controller.create);
router.get('/:code', rules.codeParam, validate, controller.get);
router.patch('/:code', requireUser('HOST', 'ADMIN'), rules.statusRules, validate, controller.changeStatus);

router.get('/:code/question', requireUser(), rules.codeParam, validate, gameplay.getQuestion);
router.post('/:code/answers', requireUser(), rules.answerRules, validate, gameplay.answer);
router.get('/:code/leaderboard', rules.leaderboardRules, validate, gameplay.leaderboard);

module.exports = router;