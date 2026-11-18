// Penjadwal pengingat: setiap beberapa detik memeriksa aktivitas yang pengingatnya sudah waktunya dikirim.
const { telegramCekMs } = require('../config/config');
const aktivitasModel = require('../models/aktivitasModel');
const telegramService = require('./telegram.service');
const { jadwalKeDate } = require('../utils/formatter');

const BATAS_TERLAMBAT_MS = 60 * 60000; // pengingat yang sudah lewat > 60 menit dari jadwal tidak dikirim lagi
let sedangJalan = false;

async function periksaPengingat() {
  if (sedangJalan || !telegramService.getStatus().aktif) return;
  sedangJalan = true;
  try {
    const sekarang = new Date();
    const daftar = await aktivitasModel.ambilJatuhTempo(sekarang);

    for (const a of daftar) {
      if (jadwalKeDate(a.tanggal, a.jam).getTime() + BATAS_TERLAMBAT_MS < sekarang.getTime()) {
        await aktivitasModel.tandaiTerkirim(a.id); // terlalu lama lewat, lewati
        continue;
      }
      try {
        await telegramService.kirimPengingat(a);
        await aktivitasModel.tandaiTerkirim(a.id);
        console.log(`[Pengingat] Terkirim: "${a.judul}" ke chat ${a.chatId}`);
      } catch (err) {
        console.error(`[Pengingat] Gagal kirim "${a.judul}": ${err.message}`);
        // 400/403: chat tidak ada atau bot diblokir, jangan dicoba terus
        if (err.kode === 400 || err.kode === 403) await aktivitasModel.tandaiTerkirim(a.id);
      }
    }
  } catch (err) {
    console.error('[Pengingat] Error:', err.message);
  } finally {
    sedangJalan = false;
  }
}

function mulaiPenjadwal() {
  setInterval(periksaPengingat, telegramCekMs);
  console.log(`[Pengingat] Penjadwal berjalan (cek tiap ${Math.round(telegramCekMs / 1000)} detik)`);
}

module.exports = { mulaiPenjadwal, periksaPengingat };
