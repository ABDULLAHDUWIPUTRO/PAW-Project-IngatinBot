import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import tg from '../../../utils/telegram';
import config from '../../../config/config';

describe('Unit: utils/telegram', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('aktif mengembalikan true jika token tersedia dan false jika kosong', () => {
    expect(tg.aktif()).toBe(Boolean(config.telegramBotToken));
  });

  it('memanggil endpoint Telegram API dan mengembalikan result', async () => {
    fetch.mockResolvedValue({
      json: vi.fn().mockResolvedValue({
        ok: true,
        result: { username: 'IngatinBot' }
      })
    });

    const res = await tg.getMe();
    expect(res).toEqual({ username: 'IngatinBot' });
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/getMe'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('melempar error dengan kode saat API mengembalikan ok: false', async () => {
    fetch.mockResolvedValue({
      json: vi.fn().mockResolvedValue({
        ok: false,
        description: 'Forbidden: bot was blocked by the user',
        error_code: 403
      })
    });

    await expect(tg.kirimPesan('111', 'Halo')).rejects.toMatchObject({
      message: 'Forbidden: bot was blocked by the user',
      kode: 403
    });
  });

  it('menjalankan helper hapusWebhook, ambilUpdate, jawabCallback, dan ubahPesan', async () => {
    fetch.mockResolvedValue({
      json: vi.fn().mockResolvedValue({ ok: true, result: true })
    });

    await tg.hapusWebhook();
    await tg.ambilUpdate(10);
    await tg.jawabCallback('cb-1', 'OK');
    await tg.ubahPesan('111', 5, 'Updated');

    expect(fetch).toHaveBeenCalledTimes(4);
  });
});