import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

describe('Unit: models/telegramUserModel', () => {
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
    const userInstance = {
      id: 1,
      chatId: '12345',
      nama: 'Abdullah',
      username: 'abdullah',
      update: vi.fn().mockResolvedValue({ id: 1, chatId: '12345', nama: 'Baru' })
    };

    const mockTelegramUser = {
      findAll: vi.fn().mockResolvedValue([userInstance]),
      findOne: vi.fn().mockResolvedValue(userInstance),
      create: vi.fn().mockResolvedValue({ id: 2, chatId: '99999', nama: 'Budi' })
    };

    const mockSequelize = {
      define: vi.fn().mockReturnValue(mockTelegramUser)
    };

    mockRequire('../../../config/database', mockSequelize);

    const modelPath = require.resolve('../../../models/telegramUserModel');
    delete require.cache[modelPath];
    const model = require(modelPath);

    return { model, mockTelegramUser, userInstance };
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

  it('menjalankan getAll dan getByChatId', async () => {
    const { model, mockTelegramUser } = loadModel();

    await model.getAll();
    expect(mockTelegramUser.findAll).toHaveBeenCalledWith({ order: [['id', 'ASC']] });

    await model.getByChatId(12345);
    expect(mockTelegramUser.findOne).toHaveBeenCalledWith({ where: { chatId: '12345' } });
  });

  it('simpan memperbarui data jika chatId sudah ada dan membuat baru jika belum ada', async () => {
    const { model, mockTelegramUser, userInstance } = loadModel();

    await model.simpan({ chatId: '12345', nama: 'Baru', username: 'baru_u' });
    expect(userInstance.update).toHaveBeenCalledWith({ nama: 'Baru', username: 'baru_u' });

    mockTelegramUser.findOne.mockResolvedValueOnce(null);
    await model.simpan({ chatId: 99999, nama: 'Budi', username: null });
    expect(mockTelegramUser.create).toHaveBeenCalledWith({
      chatId: '99999',
      nama: 'Budi',
      username: null
    });
  });
});