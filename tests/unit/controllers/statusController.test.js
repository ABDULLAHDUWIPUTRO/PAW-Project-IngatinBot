const { getStatus } = require('../../../controllers/statusController');
const config = require('../../../config/config');

describe('controllers/statusController', () => {
  it('mengembalikan status ok beserta info aplikasi', () => {
    const res = { json: vi.fn() };
    getStatus({}, res);

    const payload = res.json.mock.calls[0][0];
    expect(payload.status).toBe('ok');
    expect(payload.aplikasi).toBe(config.appName);
    expect(payload.versi).toBe(config.versi);
    expect(typeof payload.uptimeDetik).toBe('number');
  });
});