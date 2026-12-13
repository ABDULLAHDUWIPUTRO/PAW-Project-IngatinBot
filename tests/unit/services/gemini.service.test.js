import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

describe('Unit: services/gemini.service', () => {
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

  function loadService(overrides = {}) {
    const generateContent = vi.fn().mockResolvedValue({ text: '  Jawaban dari AI  ' });

    class MockGoogleGenAI {
      constructor(opts) {
        this.opts = opts;
        this.models = { generateContent };
      }
    }

    const geminiConfig = {
      apiKey: 'test-gemini-key',
      model: 'gemini-2.5-flash',
      fallbackModel: 'gemini-2.0-flash',
      systemInstruction: 'Kamu asisten IngatinBot.',
      temperature: 0.3,
      maxOutputTokens: 512,
      maxRetry: 1,
      retryDelayMs: 1,
      ...overrides.geminiConfig
    };

    const produkModel = {
      getAll: vi.fn().mockResolvedValue([
        { nama: 'Paket Pelajar', kategori: 'Akademik', harga: 0, deskripsi: 'Gratis untuk pelajar' },
        { nama: 'Paket Pro', kategori: 'Pro', harga: 25000, deskripsi: 'Fitur lengkap' }
      ]),
      ...overrides.produkModel
    };

    const aktivitasModel = {
      getAll: vi.fn().mockResolvedValue([
        {
          judul: 'Kuliah PAW',
          tanggal: '2026-12-03',
          jam: '08:00',
          selesai: false,
          chatId: '123',
          pengingatMenit: 15,
          pengingatTerkirim: false
        },
        {
          judul: 'Tugas Lama',
          tanggal: '2026-12-01',
          jam: '10:00',
          selesai: true,
          chatId: null,
          pengingatMenit: 0,
          pengingatTerkirim: true
        }
      ]),
      ...overrides.aktivitasModel
    };

    const formatter = {
      sekarangWIB: vi.fn().mockReturnValue({ tanggal: '2026-12-02', jam: '23:44' }),
      ...overrides.formatter
    };

    mockRequire('@google/genai', { GoogleGenAI: MockGoogleGenAI });
    mockRequire('../../../config/gemini', geminiConfig);
    mockRequire('../../../models/produkModel', produkModel);
    mockRequire('../../../models/aktivitasModel', aktivitasModel);
    mockRequire('../../../utils/formatter', formatter);

    const svcPath = require.resolve('../../../services/gemini.service');
    delete require.cache[svcPath];
    const svc = require(svcPath);

    return { svc, generateContent, geminiConfig, produkModel, aktivitasModel };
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

  it('buatContext menyusun ringkasan paket dan aktivitas (termasuk saat kosong)', async () => {
    const { svc } = loadService();
    const ctx = await svc.buatContext();

    expect(ctx).toContain('Paket Pelajar');
    expect(ctx).toContain('Gratis');
    expect(ctx).toContain('Rp25.000');
    expect(ctx).toContain('Kuliah PAW');
    expect(ctx).toContain('Tugas Lama');

    const { svc: emptySvc } = loadService({
      produkModel: { getAll: vi.fn().mockResolvedValue([]) },
      aktivitasModel: { getAll: vi.fn().mockResolvedValue([]) }
    });
    const emptyCtx = await emptySvc.buatContext();
    expect(emptyCtx).toContain('(belum ada paket)');
    expect(emptyCtx).toContain('(belum ada aktivitas)');
  });

  it('melempar 503 jika GEMINI_API_KEY belum diisi', async () => {
    const { svc } = loadService({ geminiConfig: { apiKey: '' } });

    await expect(svc.tanyaGemini('Halo')).rejects.toMatchObject({
      httpStatus: 503
    });
  });

  it('tanyaGemini mengembalikan jawaban bersih dan melempar 502 jika kosong', async () => {
    const { svc, generateContent } = loadService();
    const reply = await svc.tanyaGemini('Ada paket apa?');
    expect(reply).toBe('Jawaban dari AI');
    expect(generateContent).toHaveBeenCalledTimes(1);

    generateContent.mockResolvedValueOnce({ text: '   ' });
    await expect(svc.tanyaGemini('Kosong')).rejects.toMatchObject({
      httpStatus: 502
    });
  });

  it('tanyaGemini melakukan retry pada 503 lalu pindah ke fallbackModel dan memetakan error', async () => {
    const { svc, generateContent } = loadService({
      geminiConfig: { maxRetry: 1, retryDelayMs: 1 }
    });

    const err503 = new Error('High demand');
    err503.status = 503;

    generateContent
      .mockRejectedValueOnce(err503)
      .mockRejectedValueOnce(err503)
      .mockResolvedValueOnce({ text: 'Balasan dari fallback' });

    const res = await svc.tanyaGemini('Tes fallback');
    expect(res).toBe('Balasan dari fallback');

    const err429 = new Error('Quota exceeded');
    err429.status = 429;
    generateContent.mockRejectedValue(err429);
    await expect(svc.tanyaGemini('Tes 429')).rejects.toMatchObject({ httpStatus: 429 });

    const err403 = new Error('Forbidden');
    err403.status = 403;
    generateContent.mockRejectedValue(err403);
    await expect(svc.tanyaGemini('Tes 403')).rejects.toMatchObject({ httpStatus: 503 });

    const err500 = new Error('Internal');
    err500.status = 500;
    generateContent.mockRejectedValue(err500);
    await expect(svc.tanyaGemini('Tes 500')).rejects.toMatchObject({ httpStatus: 502 });
  });

  
  it('tanyaGemini mencatat penggunaan token jika provider menyediakannya', async () => {
    const { svc, generateContent } = loadService();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    generateContent.mockResolvedValueOnce({
      text: 'Jawaban',
      modelVersion: 'gemini-test',
      usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 30, totalTokenCount: 150 }
    });
    await svc.tanyaGemini('Cek token');
    expect(log).toHaveBeenCalledWith(expect.stringContaining('input=120 output=30'));
    log.mockRestore();
  });
});