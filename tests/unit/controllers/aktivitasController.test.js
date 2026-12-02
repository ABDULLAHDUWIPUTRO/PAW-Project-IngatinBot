import { describe, it, expect, vi, afterEach } from 'vitest';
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

describe('Unit: controllers/aktivitasController', () => {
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
    const aktivitasModel = {
      getAll: vi.fn().mockResolvedValue([]),
      getById: vi.fn().mockResolvedValue(null),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn().mockResolvedValue(false),
      ...overrides.aktivitasModel
    };

    const telegramUserModel = {
      getByChatId: vi.fn().mockResolvedValue({ chatId: '12345' }),
      ...overrides.telegramUserModel
    };

    const formatter = {
      sudahLewat: vi.fn().mockReturnValue(false),
      hitungIngatkanPada: vi.fn().mockReturnValue(new Date('2099-12-31T12:45:00.000Z')),
      ...overrides.formatter
    };

    const validator = {
      parseId: vi.fn((val) => {
        const n = Number(val);
        return Number.isInteger(n) && n > 0 ? n : null;
      }),
      validasiAktivitas: vi.fn((body) => {
        if (!body || !body.judul || !body.tanggal || !body.jam) {
          return { error: 'Judul, tanggal, dan jam wajib diisi' };
        }
        return {
          data: {
            judul: String(body.judul).trim(),
            tanggal: body.tanggal,
            jam: body.jam,
            chatId: body.chatId,
            pengingatMenit: body.pengingatMenit
          }
        };
      }),
      ...overrides.validator
    };

    mockRequire('../../../models/aktivitasModel', aktivitasModel);
    mockRequire('../../../models/telegramUserModel', telegramUserModel);
    mockRequire('../../../utils/formatter', formatter);
    mockRequire('../../../utils/validator', validator);

    const ctrlPath = require.resolve('../../../controllers/aktivitasController');
    delete require.cache[ctrlPath];
    const ctrl = require(ctrlPath);

    return { ctrl, aktivitasModel, telegramUserModel, formatter, validator };
  }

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

  it('getAktivitas mengembalikan daftar aktivitas', async () => {
    const daftar = [{ id: 1, judul: 'Belajar' }];
    const { ctrl, aktivitasModel } = loadController({
      aktivitasModel: { getAll: vi.fn().mockResolvedValue(daftar) }
    });
    const res = createRes();

    ctrl.getAktivitas({}, res, vi.fn());
    await flushAsync();

    expect(aktivitasModel.getAll).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith(daftar);
  });

  it('getAktivitasById menangani ID invalid (400), tidak ada (404), dan ada (200)', async () => {
    const { ctrl: cInvalid } = loadController();
    const r1 = createRes();
    cInvalid.getAktivitasById({ params: { id: 'abc' } }, r1, vi.fn());
    await flushAsync();
    expect(r1.status).toHaveBeenCalledWith(400);

    const { ctrl: cNotFound } = loadController({
      aktivitasModel: { getById: vi.fn().mockResolvedValue(null) }
    });
    const r2 = createRes();
    cNotFound.getAktivitasById({ params: { id: '99' } }, r2, vi.fn());
    await flushAsync();
    expect(r2.status).toHaveBeenCalledWith(404);

    const item = { id: 1, judul: 'Kuliah' };
    const { ctrl: cOk } = loadController({
      aktivitasModel: { getById: vi.fn().mockResolvedValue(item) }
    });
    const r3 = createRes();
    cOk.getAktivitasById({ params: { id: '1' } }, r3, vi.fn());
    await flushAsync();
    expect(r3.json).toHaveBeenCalledWith(item);
  });

  it('tambahAktivitas menangani data invalid, waktu lewat, chatId belum terhubung, dan sukses 201', async () => {
    const { ctrl: cBadBody } = loadController();
    const r1 = createRes();
    cBadBody.tambahAktivitas({ body: { judul: '' } }, r1, vi.fn());
    await flushAsync();
    expect(r1.status).toHaveBeenCalledWith(400);

    const { ctrl: cLewat } = loadController({
      formatter: { sudahLewat: vi.fn().mockReturnValue(true) }
    });
    const r2 = createRes();
    cLewat.tambahAktivitas({ body: { judul: 'Tes', tanggal: '2020-01-01', jam: '08:00' } }, r2, vi.fn());
    await flushAsync();
    expect(r2.status).toHaveBeenCalledWith(400);

    const { ctrl: cUnlinked } = loadController({
      telegramUserModel: { getByChatId: vi.fn().mockResolvedValue(null) }
    });
    const r3 = createRes();
    cUnlinked.tambahAktivitas(
      { body: { judul: 'Tes', tanggal: '2099-12-31', jam: '20:00', chatId: '999' } },
      r3,
      vi.fn()
    );
    await flushAsync();
    expect(r3.status).toHaveBeenCalledWith(400);

    const created = { id: 10, judul: 'Valid', tanggal: '2099-12-31', jam: '20:00' };
    const { ctrl: cOk, aktivitasModel, formatter } = loadController({
      aktivitasModel: { create: vi.fn().mockResolvedValue(created) }
    });
    const r4 = createRes();
    cOk.tambahAktivitas(
      { body: { judul: 'Valid', tanggal: '2099-12-31', jam: '20:00', chatId: '12345' } },
      r4,
      vi.fn()
    );
    await flushAsync();
    expect(formatter.hitungIngatkanPada).toHaveBeenCalledWith('2099-12-31', '20:00', 15);
    expect(aktivitasModel.create).toHaveBeenCalledTimes(1);
    expect(r4.status).toHaveBeenCalledWith(201);
    expect(r4.json).toHaveBeenCalledWith(created);
  });

  it('ubahAktivitas menangani ID invalid, data invalid, 404, jadwal lewat, chat belum terhubung, dan sukses', async () => {
    const { ctrl: cBadId } = loadController();
    const r1 = createRes();
    cBadId.ubahAktivitas({ params: { id: 'x' }, body: {} }, r1, vi.fn());
    await flushAsync();
    expect(r1.status).toHaveBeenCalledWith(400);

    const { ctrl: cBadBody } = loadController();
    const r2 = createRes();
    cBadBody.ubahAktivitas({ params: { id: '1' }, body: { judul: '' } }, r2, vi.fn());
    await flushAsync();
    expect(r2.status).toHaveBeenCalledWith(400);

    const { ctrl: cNotFound } = loadController({
      aktivitasModel: { getById: vi.fn().mockResolvedValue(null) }
    });
    const r3 = createRes();
    cNotFound.ubahAktivitas(
      { params: { id: '99' }, body: { judul: 'Ubah', tanggal: '2099-12-31', jam: '10:00' } },
      r3,
      vi.fn()
    );
    await flushAsync();
    expect(r3.status).toHaveBeenCalledWith(404);

    const lama = { id: 1, judul: 'Lama', tanggal: '2099-12-30', jam: '10:00', chatId: '111', pengingatMenit: 15 };

    const { ctrl: cLewat } = loadController({
      aktivitasModel: { getById: vi.fn().mockResolvedValue(lama) },
      formatter: { sudahLewat: vi.fn().mockReturnValue(true) }
    });
    const r4 = createRes();
    cLewat.ubahAktivitas(
      { params: { id: '1' }, body: { judul: 'Ubah', tanggal: '2020-01-01', jam: '10:00' } },
      r4,
      vi.fn()
    );
    await flushAsync();
    expect(r4.status).toHaveBeenCalledWith(400);

    const { ctrl: cUnlinked } = loadController({
      aktivitasModel: { getById: vi.fn().mockResolvedValue(lama) },
      telegramUserModel: { getByChatId: vi.fn().mockResolvedValue(null) }
    });
    const r5 = createRes();
    cUnlinked.ubahAktivitas(
      { params: { id: '1' }, body: { judul: 'Ubah', tanggal: '2099-12-30', jam: '10:00', chatId: '222' } },
      r5,
      vi.fn()
    );
    await flushAsync();
    expect(r5.status).toHaveBeenCalledWith(400);

    const updated = { ...lama, judul: 'Baru', pengingatMenit: 30, pengingatTerkirim: false };
    const { ctrl: cOk, aktivitasModel } = loadController({
      aktivitasModel: {
        getById: vi.fn().mockResolvedValue(lama),
        update: vi.fn().mockResolvedValue(updated)
      }
    });
    const r6 = createRes();
    cOk.ubahAktivitas(
      {
        params: { id: '1' },
        body: { judul: 'Baru', tanggal: '2099-12-31', jam: '12:00', chatId: '12345', pengingatMenit: 30 }
      },
      r6,
      vi.fn()
    );
    await flushAsync();
    expect(aktivitasModel.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        judul: 'Baru',
        pengingatTerkirim: false,
        ingatkanPada: expect.any(Date)
      })
    );
    expect(r6.json).toHaveBeenCalledWith(updated);
  });

  it('hapusAktivitas menangani ID invalid (400), tidak ada (404), dan berhasil (200)', async () => {
    const { ctrl: cBadId } = loadController();
    const r1 = createRes();
    cBadId.hapusAktivitas({ params: { id: '0' } }, r1, vi.fn());
    await flushAsync();
    expect(r1.status).toHaveBeenCalledWith(400);

    const { ctrl: cNotFound } = loadController({
      aktivitasModel: { remove: vi.fn().mockResolvedValue(false) }
    });
    const r2 = createRes();
    cNotFound.hapusAktivitas({ params: { id: '99' } }, r2, vi.fn());
    await flushAsync();
    expect(r2.status).toHaveBeenCalledWith(404);

    const { ctrl: cOk } = loadController({
      aktivitasModel: { remove: vi.fn().mockResolvedValue(true) }
    });
    const r3 = createRes();
    cOk.hapusAktivitas({ params: { id: '1' } }, r3, vi.fn());
    await flushAsync();
    expect(r3.json).toHaveBeenCalledWith({ status: 'ok', message: 'Aktivitas berhasil dihapus' });
  });
});