import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const errorHandler = require('../../../middlewares/errorHandler');

function createRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit: middlewares/errorHandler', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mengembalikan 400 saat err.type adalah entity.parse.failed', () => {
    const err = new SyntaxError('Unexpected token');
    err.type = 'entity.parse.failed';
    const res = createRes();
    const next = vi.fn();

    errorHandler(err, {}, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Format JSON tidak valid'
    });
  });

  it('mengembalikan 500 untuk error umum lainnya', () => {
    const err = new Error('Koneksi database terputus');
    const res = createRes();
    const next = vi.fn();

    errorHandler(err, {}, res, next);

    expect(console.error).toHaveBeenCalledWith('[Error]', 'Koneksi database terputus');
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Terjadi kesalahan pada server'
    });
  });
});