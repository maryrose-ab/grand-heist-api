jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn((work) => work({})) },
}));
jest.mock('../../src/repositories/question-set.repository', () => ({
  findById: jest.fn(),
  isUsedInGame: jest.fn(),
  appendQuestion: jest.fn(),
}));

const repository = require('../../src/repositories/question-set.repository');
const { addQuestion } = require('../../src/services/question-set.service');

test('two correct choices return 400 before any question is written', async () => {
  repository.findById.mockResolvedValue({ host_id: 7 });
  repository.isUsedInGame.mockResolvedValue(false);
  await expect(addQuestion(11, { user_id: 7 }, {
    question_text: 'Choose one.',
    question_type: 'TRUE_FALSE',
    choices: [
      { choice_text: 'True', is_correct: true },
      { choice_text: 'False', is_correct: true },
    ],
  })).rejects.toMatchObject({ status: 400, code: 'INVALID_CORRECT_CHOICE' });
  expect(repository.appendQuestion).not.toHaveBeenCalled();
});
