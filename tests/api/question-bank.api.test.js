const request = require('supertest');
const path = require('node:path');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');
const { bearer } = require('../setup/helpers');

const fixtures = path.resolve(__dirname, '../../postman/fixtures');
const base = '/api/v1/question-sets';
let host;

beforeAll(async () => { host = await bearer('2099-0001'); });
afterAll(() => sequelize.close());

async function createSet(title) {
  const result = await request(app).post(base).set('Authorization', host).send({ title });
  expect(result.status).toBe(201);
  return result.body.id;
}

const draft = {
  question_text: 'The vault has a door.',
  question_type: 'TRUE_FALSE',
  time_limit_sec: 20,
  choices: [
    { choice_text: 'True', is_correct: true },
    { choice_text: 'False', is_correct: false },
  ],
};

test('create, page, read, rename and delete a question set', async () => {
  const id = await createSet('API question bank sample');
  const list = await request(app).get(base + '?q=API question bank sample&page=1&limit=1&sort=title')
    .set('Authorization', host);
  expect(list.status).toBe(200);
  expect(list.body.data.map((row) => row.id)).toEqual([id]);
  expect(list.body.meta).toEqual({ page: 1, limit: 1, total: 1, pages: 1 });
  const changed = await request(app).patch(base + '/' + id).set('Authorization', host)
    .send({ title: 'Updated question bank sample' });
  expect(changed.status).toBe(200);
  expect(changed.body.title).toBe('Updated question bank sample');
  expect((await request(app).delete(base + '/' + id).set('Authorization', host)).status).toBe(204);
  const missing = await request(app).get(base + '/' + id).set('Authorization', host);
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
});

test('invalid pagination sort and foreign ownership are refused', async () => {
  const invalid = await request(app).get(base + '?sort=password_hash').set('Authorization', host);
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
  const denied = await request(app).get(base + '/1').set('Authorization', await bearer('2099-0007'));
  expect(denied.status).toBe(403);
  expect(denied.body.error.code).toBe('FORBIDDEN');
});

test('nested question changes preserve ordering and freeze once a session exists', async () => {
  const id = await createSet('API nested question sample');
  const nested = base + '/' + id + '/questions';
  const first = await request(app).post(nested).set('Authorization', host).send(draft);
  const second = await request(app).post(nested).set('Authorization', host).send({ ...draft, question_text: 'Another question?' });
  expect(first.status).toBe(201);
  expect(second.status).toBe(201);
  expect([first.body.position, second.body.position]).toEqual([1, 2]);
  const corrected = await request(app).patch(nested + '/' + first.body.question_id)
    .set('Authorization', host).send({ question_text: 'Corrected wording' });
  expect(corrected.status).toBe(200);
  expect(corrected.body.question_text).toBe('Corrected wording');
  expect((await request(app).delete(nested + '/' + first.body.question_id).set('Authorization', host)).status).toBe(204);
  const included = await request(app).get(base + '/' + id + '?include=questions').set('Authorization', host);
  expect(included.status).toBe(200);
  expect(included.body.questions.map((row) => row.position)).toEqual([1]);
  const createdGame = await request(app).post('/api/v1/sessions').set('Authorization', host).send({ set_id: id });
  expect(createdGame.status).toBe(201);
  const frozen = await request(app).post(nested).set('Authorization', host).send(draft);
  expect(frozen.status).toBe(409);
  expect(frozen.body.error.code).toBe('QUESTION_SET_IN_USE');
});

test('cover upload is served, and invalid type and size are refused', async () => {
  const id = await createSet('API cover sample');
  const url = base + '/' + id + '/cover';
  const success = await request(app).put(url).set('Authorization', host).attach('cover', path.join(fixtures, 'cover.png'));
  expect(success.status).toBe(200);
  expect(success.body.cover_url).toMatch(/^\/uploads\/covers\/set-/);
  const served = await request(app).get(success.body.cover_url);
  expect(served.status).toBe(200);
  expect(served.headers['content-type']).toMatch(/image\/png/);
  const invalid = await request(app).put(url).set('Authorization', host).attach('cover', path.join(fixtures, 'not-a-picture.txt'));
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('INVALID_FILE_TYPE');
  const oversized = await request(app).put(url).set('Authorization', host).attach('cover', path.join(fixtures, 'oversized-cover.png'));
  expect(oversized.status).toBe(413);
  expect(oversized.body.error.code).toBe('FILE_TOO_LARGE');
  const preserved = await request(app).get(base + '/' + id).set('Authorization', host);
  expect(preserved.body.cover_url).toBe(success.body.cover_url);
  expect((await request(app).delete(base + '/' + id).set('Authorization', host)).status).toBe(204);
  expect((await request(app).get(success.body.cover_url)).status).toBe(404);
});
