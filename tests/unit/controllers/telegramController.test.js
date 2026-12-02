import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

function createRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

function flushAsync() {
  return new Promise((resolve) => setTimeout(resolve, 10));
}

describe('Unit: controllers/telegramController', () => {
  const savedCache = new Map();

  function mockRequire(modulePath, exportsValue) {
    const resolved = require.resolve(modulePath);
    if (!savedCache.has(resolved)) {
      savedCache.set(resolved, require.cache[resolved]);
    }
    require.cache[resolved] = {
      id: resolved,
      filename: resolved,
      loaded: true,
      exports: exportsValue
    };
  }

  function loadController(overrides = {}) {
    const telegramService = {
      getStatus: vi.fn().mockReturnValue({ aktif: true, username: 'IngatinBot' }),
      kirimTes: vi.fn().mockResolvedValue(),
      ...overrides.telegramService
    };

    const telegramUserModel = {
      getAll: vi.fn().mockResolvedValue([
        { chatId: '123', nama: 'Abdullah', username: 'abdullah', extra: 'ignore' }
      ]),
      getByChatId: vi.fn().mockResolvedValue({ chatId: '123' }),
      ...overrides.telegramUserModel
    };

    mockRequire('../../../services/telegram.service', telegramService);
    mockRequire('../../../models/telegramUserModel', telegramUserModel);

    const ctrlPath = require.resolve('../../../controllers/telegramController');
    delete require.cache[ctrlPath];
    const ctrl = require(ctrlPath);

    return { ctrl, telegramService, telegramUserModel };
  }

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    for (const [resolved, original] of savedCache.entries()) {
      if (original) {
        require.cache[resolved] = original;
      } else {
        delete require.cache[resolved];
      }
    }
    savedCache.clear();
    vi.restoreAllMocks();
  });

  it('getStatusTelegram mengembalikan status service', () => {
    const { ctrl, telegramService } = loadController();
    const res = createRes();

    ctrl.getStatusTelegram({}, res);

    expect(telegramService.getStatus).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith({ aktif: true, username: 'IngatinBot' });
  });

  it('getPenggunaTelegram mengembalikan daftar pengguna terformat', async () => {
    const { ctrl } = loadController();
    const res = createRes();

    ctrl.getPenggunaTelegram({}, res, vi.fn());
    await flushAsync();

    expect(res.json).toHaveBeenCalledWith([
      { chatId: '123', nama: 'Abdullah', username: 'abdullah' }
    ]);
  });

  it('kirimTes mengembalikan 400 jika chatId kosong', async () => {
    const { ctrl } = loadController();
    const res = createRes();

    ctrl.kirimTes({ body: { chatId: '  ' } }, res, vi.fn());
    await flushAsync();

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'chatId wajib diisi' });
  });

  it('kirimTes mengembalikan 503 jika bot belum aktif', async () => {
    const { ctrl } = loadController({
      telegramService: {
        getStatus: vi.fn().mockReturnValue({ aktif: false })
      }
    });
    const res = createRes();

    ctrl.kirimTes({ body: { chatId: '123' } }, res, vi.fn());
    await flushAsync();

    expect(res.status).toHaveBeenCalledWith(503);
  });

  it('kirimTes mengembalikan 404 jika chatId belum terhubung', async () => {
    const { ctrl } = loadController({
      telegramUserModel: {
        getByChatId: vi.fn().mockResolvedValue(null)
      }
    });
    const res = createRes();

    ctrl.kirimTes({ body: { chatId: '999' } }, res, vi.fn());
    await flushAsync();

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('kirimTes mengembalikan 502 jika kirimTes service gagal', async () => {
    const { ctrl } = loadController({
      telegramService: {
        getStatus: vi.fn().mockReturnValue({ aktif: true }),
        kirimTes: vi.fn().mockRejectedValue(new Error('Telegram down'))
      }
    });
    const res = createRes();

    ctrl.kirimTes({ body: { chatId: '123' } }, res, vi.fn());
    await flushAsync();

    expect(res.status).toHaveBeenCalledWith(502);
  });

  it('kirimTes mengembalikan ok jika berhasil', async () => {
    const { ctrl, telegramService } = loadController();
    const res = createRes();

    ctrl.kirimTes({ body: { chatId: '123' } }, res, vi.fn());
    await flushAsync();

    expect(telegramService.kirimTes).toHaveBeenCalledWith('123');
    expect(res.json).toHaveBeenCalledWith({ status: 'ok', message: 'Pesan tes terkirim ke Telegram' });
  });
});