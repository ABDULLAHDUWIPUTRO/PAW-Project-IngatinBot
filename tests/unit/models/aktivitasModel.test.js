import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

describe('Unit: models/aktivitasModel', () => {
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
      update: vi.fn().mockResolvedValue({ id: 1, selesai: true }),
      destroy: vi.fn().mockResolvedValue()
    };

    const mockAktivitas = {
      findAll: vi.fn().mockResolvedValue([recordInstance]),
      findByPk: vi.fn().mockResolvedValue(recordInstance),
      create: vi.fn().mockResolvedValue({ id: 2, judul: 'Tugas' })
    };

    const mockSequelize = {
      define: vi.fn().mockReturnValue(mockAktivitas)
    };

    mockRequire('../../../config/database', mockSequelize);

    const modelPath = require.resolve('../../../models/aktivitasModel');
    delete require.cache[modelPath];
    const model = require(modelPath);

    return { model, mockAktivitas, recordInstance };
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
    const { model, mockAktivitas } = loadModel();

    await model.getAll();
    expect(mockAktivitas.findAll).toHaveBeenCalledWith({
      order: [['tanggal', 'ASC'], ['jam', 'ASC']]
    });

    await model.getById(1);
    expect(mockAktivitas.findByPk).toHaveBeenCalledWith(1);

    await model.create({ judul: 'Tugas' });
    expect(mockAktivitas.create).toHaveBeenCalledWith({ judul: 'Tugas' });
  });

  it('menjalankan update dan remove (termasuk saat item tidak ada)', async () => {
    const { model, mockAktivitas, recordInstance } = loadModel();

    await model.update(1, { judul: 'Baru' });
    expect(recordInstance.update).toHaveBeenCalledWith({ judul: 'Baru' });

    mockAktivitas.findByPk.mockResolvedValueOnce(null);
    expect(await model.update(999, { judul: 'X' })).toBeNull();

    expect(await model.remove(1)).toBe(true);
    expect(recordInstance.destroy).toHaveBeenCalledTimes(1);

    mockAktivitas.findByPk.mockResolvedValueOnce(null);
    expect(await model.remove(999)).toBe(false);
  });

  it('menjalankan ambilJatuhTempo, tandaiTerkirim, setSelesai, dan tunda', async () => {
    const { model, mockAktivitas, recordInstance } = loadModel();
    const sekarang = new Date('2026-12-02T12:00:00.000Z');

    await model.ambilJatuhTempo(sekarang);
    expect(mockAktivitas.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        order: [['ingatkanPada', 'ASC']]
      })
    );

    await model.tandaiTerkirim(1);
    expect(recordInstance.update).toHaveBeenCalledWith({ pengingatTerkirim: true });

    await model.setSelesai(1);
    expect(recordInstance.update).toHaveBeenCalledWith({ selesai: true });

    await model.tunda(1, 10);
    expect(recordInstance.update).toHaveBeenCalledWith(
      expect.objectContaining({ pengingatTerkirim: false, ingatkanPada: expect.any(Date) })
    );
  });
});