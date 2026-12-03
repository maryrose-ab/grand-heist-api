const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');
const { bearer } = require('../setup/helpers');

afterAll(() => sequelize.close());

test('two seated players finish a game with hidden choices and duplicate protection', async () => {
  const host = await bearer('2099-0001');
  const one = await bearer('2099-0002');
  const two = await bearer('2099-0003');
  const stranger = await bearer('2099-0004');
  const set = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: 'API game sample' });
  expect(set.status).toBe(201);
  const question = await request(app).post('/api/v1/question-sets/' + set.body.id + '/questions')
    .set('Authorization', host).send({
      question_text: 'The vault has a door.',
      question_type: 'TRUE_FALSE',
      time_limit_sec: 30,
      choices: [{ choice_text: 'True', is_correct: true }, { choice_text: 'False', is_correct: false }],
    });
  expect(question.status).toBe(201);
  const game = await request(app).post('/api/v1/sessions').set('Authorization', host).send({ set_id: set.body.id });
  expect(game.status).toBe(201);
  const url = '/api/v1/sessions/' + game.body.code;
  for (const [token, nickname] of [[one, 'API Runner'], [two, 'API Scout']]) {
    expect((await request(app).post(url + '/players').set('Authorization', token).send({ nickname })).status).toBe(201);
  }
  const started = await request(app).patch(url).set('Authorization', host).send({ status: 'playing' });
  expect(started.status).toBe(200);
  const read = await request(app).get(url + '/question').set('Authorization', one);
  expect(read.status).toBe(200);
  expect(read.body.question_id).toBe(question.body.question_id);
  expect(read.body.choices).toEqual([{ choice_id: 0, choice_text: 'True' }, { choice_id: 1, choice_text: 'False' }]);
  const data = { question_id: read.body.question_id, choice_id: 0 };
  const absent = await request(app).post(url + '/answers').send(data);
  expect(absent.status).toBe(401);
  expect(absent.body.error.code).toBe('AUTH_REQUIRED');
  const invalidChoice = await request(app).post(url + '/answers').set('Authorization', one).send({ ...data, choice_id: 3 });
  expect(invalidChoice.status).toBe(400);
  expect(invalidChoice.body.error.code).toBe('INVALID_CHOICE');
  const denied = await request(app).post(url + '/answers').set('Authorization', stranger).send(data);
  expect(denied.status).toBe(403);
  expect(denied.body.error.code).toBe('FORBIDDEN');
  const scored = await request(app).post(url + '/answers').set('Authorization', one).send(data);
  expect(scored.status).toBe(201);
  expect(scored.body.points).toBeGreaterThan(0);
  const duplicate = await request(app).post(url + '/answers').set('Authorization', one).send(data);
  expect(duplicate.status).toBe(409);
  expect(duplicate.body.error.code).toBe('ALREADY_ANSWERED');
  const wrong = await request(app).post(url + '/answers').set('Authorization', two).send({ ...data, choice_id: 1 });
  expect(wrong.status).toBe(201);
  expect(wrong.body.points).toBe(0);
  const last = await request(app).patch(url).set('Authorization', host).send({ current_position: 2 });
  expect(last.status).toBe(409);
  expect(last.body.error.code).toBe('NO_MORE_QUESTIONS');
  expect((await request(app).patch(url).set('Authorization', host).send({ status: 'ended' })).status).toBe(200);
  const rankings = await request(app).get(url + '/leaderboard');
  expect(rankings.status).toBe(200);
  expect(rankings.body.leaderboard.map(({ rank, score }) => [rank, score])).toEqual([[1, scored.body.points], [2, 0]]);
  const results = await request(app).get('/api/v1/results').set('X-Hub-Key', process.env.HUB_API_KEY);
  expect(results.status).toBe(200);
  const finished = results.body.results.find((row) => row.session_code === game.body.code);
  expect(finished.players).toHaveLength(2);
  expect(finished.players.every((player) => player.completed)).toBe(true);
});
