const { parseId, validasiProduk, validasiAktivitas } = require('../../../utils/validator');

describe('utils/validator', () => {
  describe('parseId', () => {
    it('mengembalikan angka positif untuk id valid', () => {
      expect(parseId('1')).toBe(1);
      expect(parseId(5)).toBe(5);
    });

    it('mengembalikan null untuk id tidak valid', () => {
      expect(parseId('abc')).toBeNull();
      expect(parseId('0')).toBeNull();
      expect(parseId('-1')).toBeNull();
      expect(parseId('')).toBeNull();
    });
  });

  describe('validasiProduk', () => {
    it('menerima data produk valid', () => {
      const { error, data } = validasiProduk({
        nama: 'Paket Pelajar',
        kategori: 'Akademik',
        deskripsi: 'Pengingat tugas',
        harga: 0
      });
      expect(error).toBeUndefined();
      expect(data.nama).toBe('Paket Pelajar');
      expect(data.harga).toBe(0);
    });

    it('menolak nama/kategori kosong', () => {
      const { error } = validasiProduk({ nama: '', kategori: '' });
      expect(error).toMatch(/nama dan kategori wajib/i);
    });

    it('menolak harga negatif', () => {
      const { error } = validasiProduk({
        nama: 'Paket',
        kategori: 'Akademik',
        harga: -100
      });
      expect(error).toMatch(/harga harus/i);
    });
  });

  describe('validasiAktivitas', () => {
    it('menerima data aktivitas valid', () => {
      const { error, data } = validasiAktivitas({
        judul: 'Belajar Sequelize',
        tanggal: '2026-12-10',
        jam: '19:30'
      });
      expect(error).toBeUndefined();
      expect(data.judul).toBe('Belajar Sequelize');
    });

    it('menolak format tanggal salah', () => {
      const { error } = validasiAktivitas({
        judul: 'Tes',
        tanggal: '01-12-2026',
        jam: '10:00'
      });
      expect(error).toMatch(/format tanggal/i);
    });

    it('menolak format jam salah', () => {
      const { error } = validasiAktivitas({
        judul: 'Tes',
        tanggal: '2026-12-01',
        jam: '9:00'
      });
      expect(error).toMatch(/format jam/i);
    });

    it('menerima pengingatMenit valid', () => {
      [0, 5, 10, 15, 30, 60].forEach((menit) => {
        const { error } = validasiAktivitas({
          judul: 'Tes',
          tanggal: '2026-12-10',
          jam: '20:00',
          pengingatMenit: menit
        });
        expect(error).toBeUndefined();
      });
    });

    it('menolak pengingatMenit di luar pilihan', () => {
      const { error } = validasiAktivitas({
        judul: 'Tes',
        tanggal: '2026-12-10',
        jam: '20:00',
        pengingatMenit: 7
      });
      expect(error).toMatch(/pengingatMenit harus salah satu/i);
    });
  });
});