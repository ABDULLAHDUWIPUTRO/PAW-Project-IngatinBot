import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

describe('Unit: utils/seeder', () => {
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

  it('membuat data awal produk dan aktivitas saat tabel kosong', async () => {
    const produkBulkCreate = vi.fn().mockResolvedValue([]);
    const aktivitasBulkCreate = vi.fn().mockResolvedValue([]);

    mockRequire('../../../config/config', { timezone: 'Asia/Jakarta' });
    mockRequire('../../../models/produkModel', {
      Produk: {
        count: vi.fn().mockResolvedValue(0),
        bulkCreate: produkBulkCreate
      }
    });
    mockRequire('../../../models/aktivitasModel', {
      Aktivitas: {
        count: vi.fn().mockResolvedValue(0),
        bulkCreate: aktivitasBulkCreate
      }
    });

    const seederPath = require.resolve('../../../utils/seeder');
    delete require.cache[seederPath];
    const { jalankanSeeder } = require(seederPath);

    await jalankanSeeder();

    expect(produkBulkCreate).toHaveBeenCalledTimes(1);
    expect(produkBulkCreate.mock.calls[0][0]).toHaveLength(3);

    expect(aktivitasBulkCreate).toHaveBeenCalledTimes(1);
    expect(aktivitasBulkCreate.mock.calls[0][0]).toHaveLength(2);
  });

  it('tidak membuat data duplikat jika produk dan aktivitas sudah ada', async () => {
    const produkBulkCreate = vi.fn().mockResolvedValue([]);
    const aktivitasBulkCreate = vi.fn().mockResolvedValue([]);

    mockRequire('../../../config/config', { timezone: 'Asia/Jakarta' });
    mockRequire('../../../models/produkModel', {
      Produk: {
        count: vi.fn().mockResolvedValue(3),
        bulkCreate: produkBulkCreate
      }
    });
    mockRequire('../../../models/aktivitasModel', {
      Aktivitas: {
        count: vi.fn().mockResolvedValue(2),
        bulkCreate: aktivitasBulkCreate
      }
    });

    const seederPath = require.resolve('../../../utils/seeder');
    delete require.cache[seederPath];
    const { jalankanSeeder } = require(seederPath);

    await jalankanSeeder();

    expect(produkBulkCreate).not.toHaveBeenCalled();
    expect(aktivitasBulkCreate).not.toHaveBeenCalled();
  });
});