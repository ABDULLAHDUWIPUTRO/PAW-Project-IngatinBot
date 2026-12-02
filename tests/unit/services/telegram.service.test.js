import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

describe('Unit: services/telegram.service', () => {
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

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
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

  function setupService(overrides = {}) {
    const tg = {
      aktif: vi.fn().mockReturnValue(false),
      getMe: vi.fn(),
      hapusWebhook: vi.fn(),
      ambilUpdate: vi.fn(),
      kirimPesan: vi.fn().mockResolvedValue({}),
      jawabCallback: vi.fn().mockResolvedValue({}),
      ubahPesan: vi.fn().mockResolvedValue({}),
      ...overrides.tg
    };

    const aktivitasModel = {
      getById: vi.fn(),
      setSelesai: vi.fn().mockResolvedValue(),
      tunda: vi.fn().mockResolvedValue(),
      ...overrides.aktivitasModel
    };

    const telegramUserModel = {
      simpan: vi.fn().mockResolvedValue(),
      ...overrides.telegramUserModel
    };

    const formatter = {
      formatTanggal: vi.fn().mockReturnValue('2 Desember 2026'),
      jadwalKeDate: vi.fn().mockReturnValue(new Date(Date.now() + 5 * 60000)),
      ...overrides.formatter
    };

    mockRequire('../../../utils/telegram', tg);
    mockRequire('../../../models/aktivitasModel', aktivitasModel);
    mockRequire('../../../models/telegramUserModel', telegramUserModel);
    mockRequire('../../../utils/formatter', formatter);

    const servicePath = require.resolve('../../../services/telegram.service');
    delete require.cache[servicePath];
    const service = require(servicePath);

    return { service, tg, aktivitasModel, telegramUserModel, formatter };
  }

  it('tidak mengaktifkan bot jika tg.aktif() false', async () => {
    const { service, tg } = setupService();
    await service.mulaiBot();
    expect(service.getStatus().aktif).toBe(false);
    expect(tg.getMe).not.toHaveBeenCalled();
  });

  it('menangani error saat getMe gagal pada mulaiBot', async () => {
    const { service } = setupService({
      tg: {
        aktif: vi.fn().mockReturnValue(true),
        getMe: vi.fn().mockRejectedValue(new Error('Invalid token'))
      }
    });

    await service.mulaiBot();
    expect(service.getStatus().aktif).toBe(false);
  });

  it('kirimPengingat menyusun teks dan mengirim pesan beserta inline keyboard', async () => {
    const { service, tg } = setupService();

    await service.kirimPengingat({
      id: 7,
      judul: 'Ujian PAW',
      tanggal: '2026-12-02',
      jam: '23:30',
      chatId: '98765'
    });

    expect(tg.kirimPesan).toHaveBeenCalledWith(
      '98765',
      expect.stringContaining('Ujian PAW'),
      expect.objectContaining({ inline_keyboard: expect.any(Array) })
    );
  });

  it('kirimTes mengirim pesan tes ke chatId', async () => {
    const { service, tg } = setupService();
    await service.kirimTes('555');
    expect(tg.kirimPesan).toHaveBeenCalledWith(
      '555',
      expect.stringContaining('Tes berhasil')
    );
  });

  it('mengaktifkan bot dan memproses update /start serta callback selesai melalui polling', async () => {
    let callCount = 0;
    const ambilUpdate = vi.fn().mockImplementation(async () => {
      callCount += 1;
      if (callCount === 1) {
        return [
          {
            update_id: 1,
            message: {
              chat: { id: 100 },
              from: { first_name: 'Abdullah', username: 'abdullah' },
              text: '/start'
            }
          },
          {
            update_id: 2,
            callback_query: {
              id: 'cq-1',
              data: 'selesai:1',
              message: { chat: { id: 100 }, message_id: 50 }
            }
          }
        ];
      }
      throw new Error('Stop polling in test');
    });

    const { service, tg, telegramUserModel, aktivitasModel } = setupService({
      tg: {
        aktif: vi.fn().mockReturnValue(true),
        getMe: vi.fn().mockResolvedValue({ username: 'IngatinBot' }),
        hapusWebhook: vi.fn().mockResolvedValue(),
        ambilUpdate
      },
      aktivitasModel: {
        getById: vi.fn().mockResolvedValue({ id: 1, judul: 'Belajar', chatId: '100' })
      }
    });

    await service.mulaiBot();
    await new Promise((r) => setTimeout(r, 20));

    expect(service.getStatus()).toMatchObject({
      aktif: true,
      username: 'IngatinBot',
      link: 'https://t.me/IngatinBot'
    });
    expect(telegramUserModel.simpan).toHaveBeenCalledWith({
      chatId: '100',
      nama: 'Abdullah',
      username: 'abdullah'
    });
    expect(aktivitasModel.setSelesai).toHaveBeenCalledWith(1);
    expect(tg.ubahPesan).toHaveBeenCalledWith('100', 50, '✅ Selesai: Belajar');
  });
});