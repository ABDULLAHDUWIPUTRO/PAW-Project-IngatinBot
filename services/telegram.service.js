// Bot Telegram: menerima /start (menghubungkan akun), mengirim pengingat, dan menangani tombol Selesai/Tunda.
const tg = require('../utils/telegram');
const aktivitasModel = require('../models/aktivitasModel');
const telegramUserModel = require('../models/telegramUserModel');
const { formatTanggal, jadwalKeDate } = require('../utils/formatter');

const MENIT_TUNDA = 10;
let usernameBot = null;
let berjalan = false;

const tunggu = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getStatus() {
  return {
    aktif: berjalan,
    username: usernameBot,
    link: usernameBot ? `https://t.me/${usernameBot}` : null
  };
}

const keyboardPengingat = (id) => ({
  inline_keyboard: [[
    { text: '✅ Selesai', callback_data: `selesai:${id}` },
    { text: `⏳ Tunda ${MENIT_TUNDA} menit`, callback_data: `tunda:${id}` }
  ]]
});

// Pesan pengingat aktivitas dengan tombol Selesai dan Tunda
async function kirimPengingat(a) {
  const sisa = Math.round((jadwalKeDate(a.tanggal, a.jam).getTime() - Date.now()) / 60000);
  const keterangan = sisa > 0 ? `${sisa} menit lagi` : 'sekarang waktunya!';
  const teks =
    `⏰ Pengingat aktivitas\n\n${a.judul}\n${formatTanggal(a.tanggal)}, pukul ${a.jam} WIB\n(${keterangan})`;
  await tg.kirimPesan(a.chatId, teks, keyboardPengingat(a.id));
}

const kirimTes = (chatId) =>
  tg.kirimPesan(chatId, '✅ Tes berhasil. Pengingat aktivitas dari IngatinBot akan dikirim ke chat ini.');

async function tanganiPesan(pesan) {
  const chatId = String(pesan.chat.id);
  const teks = (pesan.text || '').trim();

  if (teks.startsWith('/start')) {
    const nama = pesan.from.first_name || pesan.from.username || 'Pengguna';
    await telegramUserModel.simpan({ chatId, nama, username: pesan.from.username || null });
    await tg.kirimPesan(
      chatId,
      `Halo ${nama}! 👋\nAkun Telegram kamu sudah terhubung ke IngatinBot.\n\n` +
      'Buka website IngatinBot, tambahkan aktivitas, lalu pilih akunmu pada "Kirim ke Telegram". ' +
      'Pengingat jadwal akan dikirim ke chat ini.'
    );
    return;
  }

  await tg.kirimPesan(chatId, 'Aku hanya mengirim pengingat jadwal. Tambah atau ubah aktivitas lewat website IngatinBot. Kirim /start untuk menghubungkan akunmu.');
}

async function tanganiCallback(cq) {
  const chatId = String(cq.message.chat.id);
  const messageId = cq.message.message_id;
  const [aksi, idTeks] = String(cq.data || '').split(':');
  const aktivitas = await aktivitasModel.getById(Number(idTeks));

  // Hanya pemilik pengingat yang boleh menekan tombolnya
  if (!aktivitas || String(aktivitas.chatId) !== chatId) {
    await tg.jawabCallback(cq.id, 'Aktivitas tidak ditemukan');
    return;
  }

  if (aksi === 'selesai') {
    await aktivitasModel.setSelesai(aktivitas.id);
    await tg.jawabCallback(cq.id, 'Ditandai selesai');
    await tg.ubahPesan(chatId, messageId, `✅ Selesai: ${aktivitas.judul}`);
  } else if (aksi === 'tunda') {
    await aktivitasModel.tunda(aktivitas.id, MENIT_TUNDA);
    await tg.jawabCallback(cq.id, `Diingatkan lagi ${MENIT_TUNDA} menit lagi`);
    await tg.ubahPesan(chatId, messageId, `⏳ Ditunda ${MENIT_TUNDA} menit: ${aktivitas.judul}`);
  } else {
    await tg.jawabCallback(cq.id, 'Perintah tidak dikenal');
  }
}

async function tanganiUpdate(update) {
  if (update.message && update.message.chat) return tanganiPesan(update.message);
  if (update.callback_query && update.callback_query.message) return tanganiCallback(update.callback_query);
}

// Long polling: mengambil pesan baru dari Telegram terus-menerus
async function polling() {
  let offset = 0;
  while (berjalan) {
    try {
      const daftar = await tg.ambilUpdate(offset);
      for (const update of daftar) {
        offset = update.update_id + 1;
        try {
          await tanganiUpdate(update);
        } catch (err) {
          console.error('[Telegram] Gagal memproses update:', err.message);
        }
      }
    } catch (err) {
      console.error('[Telegram] Polling error:', err.message);
      await tunggu(5000);
    }
  }
}

async function mulaiBot() {
  if (!tg.aktif()) {
    console.log('[Telegram] TELEGRAM_BOT_TOKEN belum diisi, notifikasi Telegram dinonaktifkan');
    return;
  }
  try {
    const me = await tg.getMe();
    usernameBot = me.username;
    await tg.hapusWebhook(); // polling tidak bisa dipakai jika webhook aktif
  } catch (err) {
    console.error('[Telegram] Gagal terhubung ke bot (cek token):', err.message);
    return;
  }
  berjalan = true;
  console.log(`[Telegram] Bot @${usernameBot} aktif`);
  polling();
}

module.exports = { mulaiBot, getStatus, kirimPengingat, kirimTes };
