import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

function createRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit: controllers/chat.controller', () => {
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

  it('mengembalikan balasan sukses dari tanyaGemini', async () => {
    const tanyaGemini = vi.fn().mockResolvedValue('Halo, ada yang bisa dibantu?');
    mockRequire('../../../services/gemini.service', { tanyaGemini });

    const ctrlPath = require.resolve('../../../controllers/chat.controller');
    delete require.cache[ctrlPath];
    const { kirimChat } = require(ctrlPath);

    const req = { body: { message: 'Halo' } };
    const res = createRes();

    await kirimChat(req, res);

    expect(tanyaGemini).toHaveBeenCalledWith('Halo');
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { reply: 'Halo, ada yang bisa dibantu?' }
    });
  });

  it('mengembalikan status dan pesan kustom saat tanyaGemini melempar error dengan httpStatus & userMessage', async () => {
    const err = new Error('Rate limit');
    err.httpStatus = 429;
    err.userMessage = 'Terlalu banyak permintaan, coba lagi nanti.';
    const tanyaGemini = vi.fn().mockRejectedValue(err);
    mockRequire('../../../services/gemini.service', { tanyaGemini });

    const ctrlPath = require.resolve('../../../controllers/chat.controller');
    delete require.cache[ctrlPath];
    const { kirimChat } = require(ctrlPath);

    const req = { body: { message: 'Tes limit' } };
    const res = createRes();

    await kirimChat(req, res);

    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Terlalu banyak permintaan, coba lagi nanti.'
    });
  });

  it('mengembalikan 500 dan pesan default jika error tidak memiliki httpStatus atau userMessage', async () => {
    const tanyaGemini = vi.fn().mockRejectedValue(new Error('Gemini crash'));
    mockRequire('../../../services/gemini.service', { tanyaGemini });

    const ctrlPath = require.resolve('../../../controllers/chat.controller');
    delete require.cache[ctrlPath];
    const { kirimChat } = require(ctrlPath);

    const req = { body: { message: 'Tes error' } };
    const res = createRes();

    await kirimChat(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Terjadi kesalahan pada server'
    });
  });
});