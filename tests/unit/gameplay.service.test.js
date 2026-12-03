jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn((work) => work({})) },
}));
jest.mock('../../src/repositories/gameplay.repository', () => ({
  findQuestion: jest.fn(),
  recordAnswer: jest.fn(),
  addScore: jest.fn(),
}));
jest.mock('../../src/repositories/player.repository', () => ({ findSeat: jest.fn() }));
jest.mock('../../src/services/session.service', () => ({ findOrFail: jest.fn() }));

const { pointsFor, answer } = require('../../src/services/gameplay.service');
const sessions = require('../../src/services/session.service');
const players = require('../../src/repositories/player.repository');
const repository = require('../../src/repositories/gameplay.repository');

describe('pointsFor', () => {
  test.each([
    [0, true, 1000],
    [10000, true, 750],
    [20000, true, 500],
    [20001, true, 0],
    [0, false, 0],
  ])('elapsed %i ms, correct=%s gives %i points', (elapsed, correct, expected) => {
    expect(pointsFor({ time_limit_sec: 20 }, correct, elapsed)).toBe(expected);
  });
});

test('an unseated account cannot record an answer or add points', async () => {
  sessions.findOrFail.mockResolvedValue({ session_id: 8, status: 'playing' });
  players.findSeat.mockResolvedValue(null);
  await expect(answer('123456', { user_id: 37 }, { question_id: 5, choice_id: 0 }))
    .rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
  expect(repository.recordAnswer).not.toHaveBeenCalled();
  expect(repository.addScore).not.toHaveBeenCalled();
});
