import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

describe('Unit: models/produkModel', () => {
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

  function loadModel() {
    const recordInstance = {
      id: 1,
      nama: 'Paket Pelajar',
      update: vi.fn().mockResolvedValue({ id: 1, nama: 'Paket Updated' }),
      destroy: vi.fn().mockResolvedValue()
    };

    const mockProduk = {
      findAll: vi.fn().mockResolvedValue([recordInstance]),
      findByPk: vi.fn().mockResolvedValue(recordInstance),
      create: vi.fn().mockResolvedValue({ id: 2, nama: 'Paket Baru' })
    };

    const mockSequelize = {
      define: vi.fn().mockReturnValue(mockProduk)
    };

    mockRequire('../../../config/database', mockSequelize);

    const modelPath = require.resolve('../../../models/produkModel');
    delete require.cache[modelPath];
    const model = require(modelPath);

    return { model, mockProduk, recordInstance };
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

  it('menjalankan getAll, getById, dan create', async () => {
    const { model, mockProduk } = loadModel();

    await model.getAll();
    expect(mockProduk.findAll).toHaveBeenCalledWith({ order: [['id', 'ASC']] });

    await model.getById(1);
    expect(mockProduk.findByPk).toHaveBeenCalledWith(1);

    await model.create({ nama: 'Paket Baru' });
    expect(mockProduk.create).toHaveBeenCalledWith({ nama: 'Paket Baru' });
  });

  it('menjalankan update dan remove (termasuk saat item tidak ditemukan)', async () => {
    const { model, mockProduk, recordInstance } = loadModel();

    await model.update(1, { nama: 'Paket Updated' });
    expect(recordInstance.update).toHaveBeenCalledWith({ nama: 'Paket Updated' });

    mockProduk.findByPk.mockResolvedValueOnce(null);
    expect(await model.update(999, { nama: 'X' })).toBeNull();

    expect(await model.remove(1)).toBe(true);
    expect(recordInstance.destroy).toHaveBeenCalledTimes(1);

    mockProduk.findByPk.mockResolvedValueOnce(null);
    expect(await model.remove(999)).toBe(false);
  });
});