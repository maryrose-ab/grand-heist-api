// HTTP tests of the Week 15 documentation endpoints.
const { app, request } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('GET /openapi.json is an OpenAPI 3 document with the package version', async () => {
  const res = await request(app).get('/api/v1/openapi.json');
  expect(res.status).toBe(200);
  expect(res.body.openapi).toMatch(/^3\./);
  expect(res.body.info.version).toBe(require('../../package.json').version);
});

test('every documented operation has a summary and at least one response', async () => {
  const { body } = await request(app).get('/api/v1/openapi.json');
  const operations = Object.entries(body.paths).flatMap(([url, item]) => Object.entries(item)
    .filter(([verb]) => ['get', 'post', 'put', 'patch', 'delete'].includes(verb))
    .map(([verb, op]) => ({ name: `${verb.toUpperCase()} ${url}`, op })));
  expect(operations.length).toBeGreaterThanOrEqual(15);
  operations.forEach(({ name, op }) => {
    expect({ name, summary: Boolean(op.summary) }).toEqual({ name, summary: true });
    expect(Object.keys(op.responses || {}).length).toBeGreaterThan(0);
  });
});

test('GET /docs/ shows Swagger UI', async () => {
  const res = await request(app).get('/api/v1/docs/');
  expect(res.status).toBe(200);
  expect(res.text).toMatch(/swagger/i);
});

test('documentation is public and describes the current host and authentication schemes', async () => {
  const res = await request(app).get('/api/v1/openapi.json').set('Authorization', 'Bearer invalid-for-docs');
  expect(res.status).toBe(200);
  const { info, servers, components, paths } = res.body;
  expect(info.title).toBe('Grand Heist API');
  expect(servers).toEqual(expect.arrayContaining([expect.objectContaining({ url: '/api/v1' })]));
  expect(components.securitySchemes.bearerAuth).toMatchObject({ type: 'http', scheme: 'bearer' });
  expect(components.securitySchemes.hubKey).toMatchObject({ type: 'apiKey', name: 'X-Hub-Key' });
  expect(paths['/auth/me'].get.security).toEqual([{ bearerAuth: [] }]);
  expect(paths['/results'].get.security).toEqual([{ hubKey: [] }]);
});

test('Swagger initializer uses the Grand Heist specification', async () => {
  const res = await request(app).get('/api/v1/docs/swagger-ui-init.js');
  expect(res.status).toBe(200);
  expect(res.headers['content-type']).toMatch(/javascript/);
  expect(res.text).toContain('Grand Heist API');
  expect(res.text).toContain('"/sessions/{code}/answers"');
});
