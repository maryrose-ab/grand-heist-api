const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');
const { bearer } = require('../setup/helpers');

afterAll(() => sequelize.close());

test('host creates a session, player joins and rejoins the same seat', async () => {
  const host = await bearer('2099-0001');
  const player = await bearer('2099-0002');
  const created = await request(app).post('/api/v1/sessions').set('Authorization', host).send({ set_id: 1 });
  expect(created.status).toBe(201);
  const url = '/api/v1/sessions/' + created.body.code;
  const joined = await request(app).post(url + '/players').set('Authorization', player).send({ nickname: 'API Seat' });
  expect(joined.status).toBe(201);
  const rejoined = await request(app).post(url + '/players').set('Authorization', player).send({ nickname: 'API Seat' });
  expect(rejoined.status).toBe(200);
  expect(rejoined.body.player_id).toBe(joined.body.player_id);
  const listed = await request(app).get(url + '/players');
  expect(listed.status).toBe(200);
  expect(listed.body).toEqual(expect.arrayContaining([expect.objectContaining({ player_id: joined.body.player_id })]));
  const ended = await request(app).patch(url).set('Authorization', host).send({ status: 'ended' });
  expect(ended.status).toBe(200);
  const late = await request(app).post(url + '/players').set('Authorization', await bearer('2099-0003')).send({ nickname: 'Too Late' });
  expect(late.status).toBe(409);
  expect(late.body.error.code).toBe('SESSION_ENDED');
});

test('bad and missing session codes fail clearly', async () => {
  const invalid = await request(app).get('/api/v1/sessions/abc');
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
  const missing = await request(app).get('/api/v1/sessions/999999');
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('SESSION_NOT_FOUND');
});
