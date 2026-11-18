const aktivitasModel = require('../models/aktivitasModel');
const telegramUserModel = require('../models/telegramUserModel');
const asyncHandler = require('../utils/asyncHandler');
const { sudahLewat, hitungIngatkanPada } = require('../utils/formatter');
const { parseId, validasiAktivitas } = require('../utils/validator');

const PESAN_LEWAT = 'Waktu aktivitas sudah lewat. Pilih tanggal dan jam yang akan datang.';
const PESAN_BELUM_TERHUBUNG = 'Akun Telegram belum terhubung. Kirim /start ke bot Telegram terlebih dahulu.';

const getAktivitas = asyncHandler(async (req, res) => {
  res.json(await aktivitasModel.getAll());
});

const getAktivitasById = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ status: 'error', message: 'ID tidak valid' });

  const item = await aktivitasModel.getById(id);
  if (!item) return res.status(404).json({ status: 'error', message: 'Aktivitas tidak ditemukan' });
  res.json(item);
});

const tambahAktivitas = asyncHandler(async (req, res) => {
  const { error, data } = validasiAktivitas(req.body);
  if (error) return res.status(400).json({ status: 'error', message: error });

  if (sudahLewat(data.tanggal, data.jam)) {
    return res.status(400).json({ status: 'error', message: PESAN_LEWAT });
  }

  if (data.chatId && !(await telegramUserModel.getByChatId(data.chatId))) {
    return res.status(400).json({ status: 'error', message: PESAN_BELUM_TERHUBUNG });
  }

  // Waktu pengingat = jadwal dikurangi N menit (default 15)
  data.ingatkanPada = hitungIngatkanPada(data.tanggal, data.jam, data.pengingatMenit ?? 15);

  res.status(201).json(await aktivitasModel.create(data));
});

const ubahAktivitas = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ status: 'error', message: 'ID tidak valid' });

  const { error, data } = validasiAktivitas(req.body);
  if (error) return res.status(400).json({ status: 'error', message: error });

  const lama = await aktivitasModel.getById(id);
  if (!lama) return res.status(404).json({ status: 'error', message: 'Aktivitas tidak ditemukan' });

  // Hanya tolak waktu lampau jika jadwal memang diubah (menandai selesai pada aktivitas lama tetap boleh)
  const jadwalBerubah = data.tanggal !== lama.tanggal || data.jam !== lama.jam;
  if (jadwalBerubah && sudahLewat(data.tanggal, data.jam)) {
    return res.status(400).json({ status: 'error', message: PESAN_LEWAT });
  }

  const chatBerubah = data.chatId !== undefined && data.chatId !== lama.chatId;
  const menitBerubah = data.pengingatMenit !== undefined && data.pengingatMenit !== lama.pengingatMenit;

  if (chatBerubah && data.chatId && !(await telegramUserModel.getByChatId(data.chatId))) {
    return res.status(400).json({ status: 'error', message: PESAN_BELUM_TERHUBUNG });
  }

  // Jadwal, waktu pengingat, atau tujuan berubah: hitung ulang dan kirim lagi
  if (jadwalBerubah || menitBerubah || chatBerubah) {
    data.ingatkanPada = hitungIngatkanPada(data.tanggal, data.jam, data.pengingatMenit ?? lama.pengingatMenit);
    data.pengingatTerkirim = false;
  }

  res.json(await aktivitasModel.update(id, data));
});

const hapusAktivitas = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ status: 'error', message: 'ID tidak valid' });

  const berhasil = await aktivitasModel.remove(id);
  if (!berhasil) return res.status(404).json({ status: 'error', message: 'Aktivitas tidak ditemukan' });
  res.json({ status: 'ok', message: 'Aktivitas berhasil dihapus' });
});

module.exports = { getAktivitas, getAktivitasById, tambahAktivitas, ubahAktivitas, hapusAktivitas };
