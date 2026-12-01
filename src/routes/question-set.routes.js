const { Router } = require('express');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const uploadCover = require('../middlewares/upload-cover');
const rules = require('../validators/question-set.validator');
const controller = require('../controllers/question-set.controller');

const router = Router();

// Every question-set endpoint is for hosts.
router.use(requireUser('HOST'));

router.get('/', rules.listRules, validate, controller.list);
router.post('/', rules.createRules, validate, controller.create);
router.get('/:id', rules.getRules, validate, controller.get);
router.patch('/:id', rules.updateRules, validate, controller.update);
router.delete('/:id', rules.idParam, validate, controller.remove);

router.get('/:id/questions', rules.idParam, rules.listQuestionsRules, validate, controller.listQuestions);
router.post('/:id/questions', rules.createQuestionRules, validate, controller.addQuestion);
router.patch('/:id/questions/:questionId', rules.updateQuestionRules, validate, controller.updateQuestion);
router.delete('/:id/questions/:questionId', rules.questionParams, validate, controller.removeQuestion);
router.put('/:id/cover', rules.idParam, validate, uploadCover, controller.uploadCover);

module.exports = router;