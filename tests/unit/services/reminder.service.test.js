import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

describe('Unit: services/reminder.service', () => {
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
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-02T12:00:00.000Z'));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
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

  function setupReminder({
    aktif = true,
    daftar = [],
    jadwalDate = new Date('2026-12-02T11:55:00.000Z'),
    kirimImpl = async () => {},
    ambilImpl = null,
    tandaiImpl = async () => {},
    cekMs = 1000
  } = {}) {
    const getStatus = vi.fn().mockReturnValue({ aktif });
    const kirimPengingat = vi.fn().mockImplementation(kirimImpl);
    const ambilJatuhTempo = ambilImpl
      ? vi.fn().mockImplementation(ambilImpl)
      : vi.fn().mockResolvedValue(daftar);
    const tandaiTerkirim = vi.fn().mockImplementation(tandaiImpl);
    const jadwalKeDate = vi.fn().mockReturnValue(jadwalDate);

    mockRequire('../../../config/config', { telegramCekMs: cekMs });
    mockRequire('../../../services/telegram.service', { getStatus, kirimPengingat });
    mockRequire('../../../models/aktivitasModel', { ambilJatuhTempo, tandaiTerkirim });
    mockRequire('../../../utils/formatter', { jadwalKeDate });

    const reminderPath = require.resolve('../../../services/reminder.service');
    delete require.cache[reminderPath];
    const service = require(reminderPath);

    return {
      ...service,
      mocks: { getStatus, kirimPengingat, ambilJatuhTempo, tandaiTerkirim, jadwalKeDate }
    };
  }

  it('tidak memproses jika bot telegram nonaktif', async () => {
    const { periksaPengingat, mocks } = setupReminder({ aktif: false });
    await periksaPengingat();
    expect(mocks.ambilJatuhTempo).not.toHaveBeenCalled();
  });

  it('mengirim pengingat valid dan menandai terkirim', async () => {
    const { periksaPengingat, mocks } = setupReminder({
      aktif: true,
      daftar: [{ id: 1, judul: 'Kuliah PAW', tanggal: '2026-12-02', jam: '18:55', chatId: '12345' }]
    });

    await periksaPengingat();

    expect(mocks.kirimPengingat).toHaveBeenCalledTimes(1);
    expect(mocks.tandaiTerkirim).toHaveBeenCalledWith(1);
  });

  it('melewati dan menandai terkirim jika sudah lewat > 60 menit', async () => {
    const { periksaPengingat, mocks } = setupReminder({
      aktif: true,
      jadwalDate: new Date('2026-12-02T10:00:00.000Z'),
      daftar: [{ id: 2, judul: 'Tugas Lama', tanggal: '2026-12-02', jam: '17:00', chatId: '12345' }]
    });

    await periksaPengingat();

    expect(mocks.kirimPengingat).not.toHaveBeenCalled();
    expect(mocks.tandaiTerkirim).toHaveBeenCalledWith(2);
  });

  it('menandai terkirim jika kirimPengingat gagal dengan kode 400 atau 403', async () => {
    const err403 = new Error('Forbidden');
    err403.kode = 403;

    const { periksaPengingat, mocks } = setupReminder({
      aktif: true,
      daftar: [{ id: 3, judul: 'Blocked User', tanggal: '2026-12-02', jam: '18:55', chatId: '999' }],
      kirimImpl: async () => {
        throw err403;
      }
    });

    await periksaPengingat();

    expect(mocks.tandaiTerkirim).toHaveBeenCalledWith(3);
  });

  it('menangani error jika kirimPengingat gagal dengan kode selain 400/403', async () => {
    const err500 = new Error('Temporary error');
    err500.kode = 500;

    const { periksaPengingat, mocks } = setupReminder({
      aktif: true,
      daftar: [{ id: 4, judul: 'Network Glitch', tanggal: '2026-12-02', jam: '18:55', chatId: '999' }],
      kirimImpl: async () => {
        throw err500;
      }
    });

    await periksaPengingat();

    expect(mocks.tandaiTerkirim).not.toHaveBeenCalled();
  });

  it('menangani error saat ambilJatuhTempo gagal', async () => {
    const { periksaPengingat } = setupReminder({
      aktif: true,
      ambilImpl: async () => {
        throw new Error('DB down');
      }
    });

    await expect(periksaPengingat()).resolves.toBeUndefined();
  });

  it('mulaiPenjadwal menjadwalkan interval pemeriksaan', async () => {
    const { mulaiPenjadwal, mocks } = setupReminder({ aktif: false, cekMs: 1000 });

    mulaiPenjadwal();
    await vi.advanceTimersByTimeAsync(1000);

    expect(mocks.getStatus).toHaveBeenCalled();
  });
});