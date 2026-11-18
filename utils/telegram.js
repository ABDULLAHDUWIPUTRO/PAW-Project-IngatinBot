// Klien sederhana Telegram Bot API (memakai fetch bawaan Node). Token dibaca dari .env.
const { telegramBotToken } = require('../config/config');

const aktif = () => Boolean(telegramBotToken);

async function panggil(method, payload = {}, timeoutMs = 15000) {
  if (!aktif()) throw new Error('TELEGRAM_BOT_TOKEN belum diisi di .env');

  const ctrl = new AbortController();
  const batas = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://api.telegram.org/bot${telegramBotToken}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
    const data = await res.json();
    if (!data.ok) {
      const err = new Error(data.description || 'Telegram API error');
      err.kode = data.error_code;
      throw err;
    }
    return data.result;
  } finally {
    clearTimeout(batas);
  }
}

module.exports = {
  aktif,
  getMe: () => panggil('getMe'),
  hapusWebhook: () => panggil('deleteWebhook'),
  ambilUpdate: (offset) =>
    panggil('getUpdates', { offset, timeout: 25, allowed_updates: ['message', 'callback_query'] }, 40000),
  kirimPesan: (chatId, teks, replyMarkup) =>
    panggil('sendMessage', { chat_id: chatId, text: teks, reply_markup: replyMarkup }),
  jawabCallback: (id, teks) => panggil('answerCallbackQuery', { callback_query_id: id, text: teks }),
  ubahPesan: (chatId, messageId, teks) =>
    panggil('editMessageText', { chat_id: chatId, message_id: messageId, text: teks })
};
