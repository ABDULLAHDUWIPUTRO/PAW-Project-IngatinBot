const request = require('supertest');
const app = require('../fixtures/app');

describe('Integration: GET /api/status', () => {
  it('mengembalikan status 200 dan body yang benar', async () => {
    const res = await request(app).get('/api/status');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      aplikasi: 'IngatinBot',
      versi: '1.0.0'
    });
  });
});