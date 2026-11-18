const telegramService = require('../services/telegram.service');
const telegramUserModel = require('../models/telegramUserModel');
const asyncHandler = require('../utils/asyncHandler');

const getStatusTelegram = (req, res) => {
  res.json(telegramService.getStatus());
};

const getPenggunaTelegram = asyncHandler(async (req, res) => {
  const daftar = await telegramUserModel.getAll();
  res.json(daftar.map(({ chatId, nama, username }) => ({ chatId, nama, username })));
});

const kirimTes = asyncHandler(async (req, res) => {
  const chatId = String((req.body && req.body.chatId) || '').trim();
  if (!chatId) return res.status(400).json({ status: 'error', message: 'chatId wajib diisi' });

  if (!telegramService.getStatus().aktif) {
    return res.status(503).json({ status: 'error', message: 'Bot Telegram belum aktif. Isi TELEGRAM_BOT_TOKEN di .env.' });
  }
  if (!(await telegramUserModel.getByChatId(chatId))) {
    return res.status(404).json({ status: 'error', message: 'Akun Telegram belum terhubung. Kirim /start ke bot terlebih dahulu.' });
  }

  try {
    await telegramService.kirimTes(chatId);
  } catch (err) {
    console.error('[Telegram] Gagal kirim tes:', err.message);
    return res.status(502).json({ status: 'error', message: 'Gagal mengirim pesan ke Telegram.' });
  }
  res.json({ status: 'ok', message: 'Pesan tes terkirim ke Telegram' });
});

module.exports = { getStatusTelegram, getPenggunaTelegram, kirimTes };
