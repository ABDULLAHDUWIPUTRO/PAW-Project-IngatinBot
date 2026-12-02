const asyncHandler = require('../../../utils/asyncHandler');

describe('utils/asyncHandler', () => {
  it('meneruskan error ke next jika fungsi melempar error', async () => {
    const next = vi.fn();
    const error = new Error('gagal');

    const handler = asyncHandler(async () => {
      throw error;
    });

    await handler({}, {}, next);
    expect(next).toHaveBeenCalledWith(error);
  });

  it('tidak memanggil next jika sukses', async () => {
    const next = vi.fn();
    const handler = asyncHandler(async () => 'ok');
    await handler({}, {}, next);
    expect(next).not.toHaveBeenCalled();
  });
});