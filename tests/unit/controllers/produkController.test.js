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

describe('Unit: controllers/produkController', () => {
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
    const produkModel = {
      getAll: vi.fn().mockResolvedValue([]),
      getById: vi.fn().mockResolvedValue(null),
      create: vi.fn(),
      update: vi.fn().mockResolvedValue(null),
      remove: vi.fn().mockResolvedValue(false),
      ...overrides.produkModel
    };

    const validator = {
      parseId: vi.fn((val) => {
        const n = Number(val);
        return Number.isInteger(n) && n > 0 ? n : null;
      }),
      validasiProduk: vi.fn((body) => {
        if (!body || !body.nama || !body.kategori) {
          return { error: 'Nama dan kategori wajib diisi' };
        }
        return {
          data: {
            nama: String(body.nama).trim(),
            kategori: String(body.kategori).trim(),
            deskripsi: String(body.deskripsi || '').trim(),
            harga: Number(body.harga) || 0
          }
        };
      }),
      ...overrides.validator
    };

    mockRequire('../../../models/produkModel', produkModel);
    mockRequire('../../../utils/validator', validator);

    const ctrlPath = require.resolve('../../../controllers/produkController');
    delete require.cache[ctrlPath];
    const ctrl = require(ctrlPath);

    return { ctrl, produkModel, validator };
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

  it('getProduk mengembalikan daftar produk', async () => {
    const daftar = [{ id: 1, nama: 'Paket Pelajar', kategori: 'Akademik', harga: 0 }];
    const { ctrl, produkModel } = loadController({
      produkModel: { getAll: vi.fn().mockResolvedValue(daftar) }
    });

    const res = createRes();
    const next = vi.fn();
    ctrl.getProduk({ query: {} }, res, next);
    await flushAsync();

    expect(produkModel.getAll).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith(daftar);
  });

  it('getProdukById mengembalikan 400 jika ID tidak valid', async () => {
    const { ctrl } = loadController();
    const res = createRes();
    const next = vi.fn();

    ctrl.getProdukById({ params: { id: 'abc' } }, res, next);
    await flushAsync();

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'ID tidak valid' });
  });

  it('getProdukById mengembalikan 404 jika produk tidak ditemukan', async () => {
    const { ctrl } = loadController({
      produkModel: { getById: vi.fn().mockResolvedValue(null) }
    });
    const res = createRes();
    const next = vi.fn();

    ctrl.getProdukById({ params: { id: '99' } }, res, next);
    await flushAsync();

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Produk tidak ditemukan' });
  });

  it('getProdukById mengembalikan data produk jika ditemukan', async () => {
    const item = { id: 1, nama: 'Paket Pelajar' };
    const { ctrl } = loadController({
      produkModel: { getById: vi.fn().mockResolvedValue(item) }
    });
    const res = createRes();
    const next = vi.fn();

    ctrl.getProdukById({ params: { id: '1' } }, res, next);
    await flushAsync();

    expect(res.json).toHaveBeenCalledWith(item);
  });

  it('tambahProduk mengembalikan 400 jika data tidak valid', async () => {
    const { ctrl } = loadController();
    const res = createRes();
    const next = vi.fn();

    ctrl.tambahProduk({ body: { nama: '' } }, res, next);
    await flushAsync();

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ status: 'error', message: 'Nama dan kategori wajib diisi' });
  });

  it('tambahProduk mengembalikan 201 saat berhasil membuat produk', async () => {
    const created = { id: 2, nama: 'Paket Pro', kategori: 'Umum', deskripsi: '', harga: 25000 };
    const { ctrl, produkModel } = loadController({
      produkModel: { create: vi.fn().mockResolvedValue(created) }
    });
    const res = createRes();
    const next = vi.fn();

    ctrl.tambahProduk({ body: { nama: 'Paket Pro', kategori: 'Umum', harga: 25000 } }, res, next);
    await flushAsync();

    expect(produkModel.create).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(created);
  });

  it('ubahProduk menangani ID invalid, data invalid, 404, dan sukses 200', async () => {
    const { ctrl: ctrlInvalidId } = loadController();
    const res1 = createRes();
    ctrlInvalidId.ubahProduk({ params: { id: 'x' }, body: {} }, res1, vi.fn());
    await flushAsync();
    expect(res1.status).toHaveBeenCalledWith(400);

    const { ctrl: ctrlInvalidBody } = loadController();
    const res2 = createRes();
    ctrlInvalidBody.ubahProduk({ params: { id: '1' }, body: { nama: '' } }, res2, vi.fn());
    await flushAsync();
    expect(res2.status).toHaveBeenCalledWith(400);

    const { ctrl: ctrlNotFound } = loadController({
      produkModel: { update: vi.fn().mockResolvedValue(null) }
    });
    const res3 = createRes();
    ctrlNotFound.ubahProduk(
      { params: { id: '1' }, body: { nama: 'Edit', kategori: 'Umum' } },
      res3,
      vi.fn()
    );
    await flushAsync();
    expect(res3.status).toHaveBeenCalledWith(404);

    const updated = { id: 1, nama: 'Edit', kategori: 'Umum', deskripsi: '', harga: 0 };
    const { ctrl: ctrlOk } = loadController({
      produkModel: { update: vi.fn().mockResolvedValue(updated) }
    });
    const res4 = createRes();
    ctrlOk.ubahProduk(
      { params: { id: '1' }, body: { nama: 'Edit', kategori: 'Umum' } },
      res4,
      vi.fn()
    );
    await flushAsync();
    expect(res4.json).toHaveBeenCalledWith(updated);
  });

  it('hapusProduk menangani ID invalid, 404, dan sukses 200', async () => {
    const { ctrl: ctrlInvalid } = loadController();
    const res1 = createRes();
    ctrlInvalid.hapusProduk({ params: { id: 'bad' } }, res1, vi.fn());
    await flushAsync();
    expect(res1.status).toHaveBeenCalledWith(400);

    const { ctrl: ctrlNotFound } = loadController({
      produkModel: { remove: vi.fn().mockResolvedValue(false) }
    });
    const res2 = createRes();
    ctrlNotFound.hapusProduk({ params: { id: '99' } }, res2, vi.fn());
    await flushAsync();
    expect(res2.status).toHaveBeenCalledWith(404);

    const { ctrl: ctrlOk } = loadController({
      produkModel: { remove: vi.fn().mockResolvedValue(true) }
    });
    const res3 = createRes();
    ctrlOk.hapusProduk({ params: { id: '1' } }, res3, vi.fn());
    await flushAsync();
    expect(res3.json).toHaveBeenCalledWith({ status: 'ok', message: 'Produk berhasil dihapus' });
  });
});