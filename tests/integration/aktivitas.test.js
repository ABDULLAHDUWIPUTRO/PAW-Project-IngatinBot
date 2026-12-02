import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

const mocks = vi.hoisted(() => ({
  aktivitasModel: {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn()
  },
  telegramUserModel: {
    getByChatId: vi.fn()
  }
}));

vi.mock('../../models/aktivitasModel', () => ({
  default: mocks.aktivitasModel,
  ...mocks.aktivitasModel
}));

vi.mock('../../models/telegramUserModel', () => ({
  default: mocks.telegramUserModel,
  ...mocks.telegramUserModel
}));

import app from '../fixtures/app';

describe('Integration: CRUD /api/aktivitas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/aktivitas mengembalikan daftar', async () => {
    mocks.aktivitasModel.getAll.mockResolvedValue([{ id: 1, judul: 'Belajar' }]);
    const res = await request(app).get('/api/aktivitas');
    expect(res.status).toBe(200);
  });

  it('POST menolak waktu yang sudah lewat', async () => {
    const res = await request(app).post('/api/aktivitas').send({
      judul: 'Lama',
      tanggal: '2020-01-01',
      jam: '10:00'
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/sudah lewat/i);
  });

  it('POST menolak chatId yang belum terhubung', async () => {
    mocks.telegramUserModel.getByChatId.mockResolvedValue(null);
    const res = await request(app).post('/api/aktivitas').send({
      judul: 'Tes',
      tanggal: '2099-12-31',
      jam: '20:00',
      chatId: '999999'
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/belum terhubung/i);
  });

  it('POST berhasil dengan data valid', async () => {
    mocks.aktivitasModel.create.mockResolvedValue({ id: 10, judul: 'Valid' });
    const res = await request(app).post('/api/aktivitas').send({
      judul: 'Valid',
      tanggal: '2099-12-31',
      jam: '20:00'
    });
    expect(res.status).toBe(201);
  });
});