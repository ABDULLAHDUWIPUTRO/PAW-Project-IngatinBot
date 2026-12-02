import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

const mocks = vi.hoisted(() => ({
  telegramService: {
    getStatus: vi.fn(),
    kirimTes: vi.fn()
  },
  telegramUserModel: {
    getAll: vi.fn(),
    getByChatId: vi.fn()
  }
}));

vi.mock('../../services/telegram.service', () => ({
  default: mocks.telegramService,
  ...mocks.telegramService
}));

vi.mock('../../models/telegramUserModel', () => ({
  default: mocks.telegramUserModel,
  ...mocks.telegramUserModel
}));

import app from '../fixtures/app';

describe('Integration: Telegram endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/telegram/status', async () => {
    const res = await request(app).get('/api/telegram/status');
    expect(res.status).toBe(200);
    expect(typeof res.body.aktif).toBe('boolean');
  });

  it('POST /api/telegram/tes menolak jika bot nonaktif', async () => {
    mocks.telegramService.getStatus.mockReturnValue({ aktif: false });
    const res = await request(app)
      .post('/api/telegram/tes')
      .send({ chatId: '111' });
    expect(res.status).toBe(503);
  });
});