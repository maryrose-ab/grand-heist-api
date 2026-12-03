const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');
const { bearer } = require('../setup/helpers');

afterAll(() => sequelize.close());

test('an admin can list users and change a newly registered account’s role', async () => {
  const admin = await bearer('2099-0008');
  const created = await request(app).post('/api/v1/auth/register').send({
    school_id: '2099-9003', full_name: 'New Host', email: 'new.host@example.test',
    password: 'Fixture-Only-123',
  });
  expect(created.status).toBe(201);
  const id = created.body.user.user_id;
  const listed = await request(app).get('/api/v1/users').set('Authorization', admin);
  expect(listed.status).toBe(200);
  expect(listed.body.users).toEqual(expect.arrayContaining([expect.objectContaining({ user_id: id })]));
  expect(JSON.stringify(listed.body)).not.toContain('password_hash');
  const changed = await request(app).patch('/api/v1/users/' + id + '/role')
    .set('Authorization', admin).send({ role: 'HOST' });
  expect(changed.status).toBe(200);
  expect(changed.body.user.role).toBe('HOST');
});

test('admin receives a 404 when changing a missing user', async () => {
  const response = await request(app).patch('/api/v1/users/2147483647/role')
    .set('Authorization', await bearer('2099-0008')).send({ role: 'HOST' });
  expect(response.status).toBe(404);
  expect(response.body.error.code).toBe('USER_NOT_FOUND');
});

test('admin cannot change their own role', async () => {
  const admin = await bearer('2099-0008');
  const profile = await request(app).get('/api/v1/auth/me').set('Authorization', admin);
  const response = await request(app).patch('/api/v1/users/' + profile.body.user.user_id + '/role')
    .set('Authorization', admin).send({ role: 'PLAYER' });
  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe('SELF_ROLE_CHANGE');
});
