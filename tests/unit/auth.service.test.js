jest.mock('../../src/repositories/user.repository', () => ({
  findForLogin: jest.fn(),
  create: jest.fn(),
}));
jest.mock('../../src/security/password', () => ({
  hash: jest.fn(),
  matches: jest.fn(),
}));
jest.mock('../../src/security/token', () => ({ issue: jest.fn() }));

const users = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const { login, register } = require('../../src/services/auth.service');

test('an unknown school ID and a wrong password receive the same error', async () => {
  users.findForLogin.mockResolvedValueOnce(null).mockResolvedValueOnce({ password_hash: 'mock-hash' });
  password.matches.mockResolvedValue(false);
  const outcomes = await Promise.allSettled([
    login({ school_id: '2099-9998', password: 'Wrong-Example-123' }),
    login({ school_id: '2099-0001', password: 'Wrong-Example-123' }),
  ]);
  for (const result of outcomes) {
    expect(result.status).toBe('rejected');
    expect(result.reason).toMatchObject({
      status: 401, code: 'INVALID_CREDENTIALS', message: 'School ID or password is incorrect.',
    });
  }
  expect(password.matches).toHaveBeenCalledWith('Wrong-Example-123', undefined);
  expect(password.matches).toHaveBeenCalledWith('Wrong-Example-123', 'mock-hash');
});

test('registration hashes the supplied password and creates a PLAYER', async () => {
  password.hash.mockResolvedValue('mock-hash');
  await register({
    school_id: '2099-9998', full_name: 'Unit Test', email: 'unit@example.test',
    password: 'Fixture-Only-123', role: 'ADMIN',
  });
  expect(users.create).toHaveBeenCalledWith({
    school_id: '2099-9998', full_name: 'Unit Test', email: 'unit@example.test',
    password_hash: 'mock-hash', role: 'PLAYER',
  });
});
