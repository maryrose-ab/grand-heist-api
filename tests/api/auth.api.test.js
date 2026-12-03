const request = require('supertest');
const app = require('../../src/app');
const { sequelize, User } = require('../../src/models');
const { bearer } = require('../setup/helpers');

afterAll(() => sequelize.close());

const signup = {
  school_id: '2099-9001', full_name: 'Test Recruit', email: 'test.recruit@example.test',
  password: 'Fixture-Only-123', role: 'ADMIN',
};

test('register, hash the password, and log in as PLAYER', async () => {
  const response = await request(app).post('/api/v1/auth/register').send(signup);
  expect(response.status).toBe(201);
  expect(response.body.user.role).toBe('PLAYER');
  expect(JSON.stringify(response.body)).not.toContain('password_hash');
  const stored = await User.scope('withPassword').findOne({ where: { school_id: signup.school_id } });
  expect(stored.password_hash).toMatch(/^\$2[aby]\$/);
  const login = await request(app).post('/api/v1/auth/login').send(signup);
  expect(login.status).toBe(200);
  expect(login.body.token).toEqual(expect.any(String));
  const profile = await request(app).get('/api/v1/auth/me').set('Authorization', 'Bearer ' + login.body.token);
  expect(profile.status).toBe(200);
  expect(profile.body.user.school_id).toBe(signup.school_id);
  expect(profile.body.user).not.toHaveProperty('password_hash');
  const duplicate = await request(app).post('/api/v1/auth/register').send(signup);
  expect(duplicate.status).toBe(409);
  expect(duplicate.body.error.code).toBe('SCHOOL_ID_TAKEN');
});

test('weak password is rejected', async () => {
  const response = await request(app).post('/api/v1/auth/register')
    .send({ ...signup, school_id: '2099-9002', password: 'abc' });
  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_FAILED');
});

test('unknown school ID and wrong password produce the same response', async () => {
  const wrong = { password: 'Incorrect-123' };
  const known = await request(app).post('/api/v1/auth/login').send({ ...wrong, school_id: '2099-0001' });
  const unknown = await request(app).post('/api/v1/auth/login').send({ ...wrong, school_id: '2099-9999' });
  expect(known.status).toBe(401);
  expect(unknown.status).toBe(401);
  expect(known.body).toEqual(unknown.body);
  expect(known.body.error.code).toBe('INVALID_CREDENTIALS');
});

test('protected user listing rejects missing credentials and a PLAYER role', async () => {
  const absent = await request(app).get('/api/v1/users');
  expect(absent.status).toBe(401);
  expect(absent.body.error.code).toBe('AUTH_REQUIRED');
  const denied = await request(app).get('/api/v1/users').set('Authorization', await bearer('2099-0002'));
  expect(denied.status).toBe(403);
  expect(denied.body.error.code).toBe('FORBIDDEN');
});

test('a damaged JWT returns INVALID_TOKEN', async () => {
  const response = await request(app).get('/api/v1/auth/me').set('Authorization', 'Bearer invalid.jwt.value');
  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('INVALID_TOKEN');
});
