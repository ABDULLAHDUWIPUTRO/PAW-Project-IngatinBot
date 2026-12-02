const {
  formatTimestamp,
  formatTanggal,
  sekarangWIB,
  sudahLewat,
  jadwalKeDate,
  hitungIngatkanPada
} = require('../../../utils/formatter');

describe('utils/formatter', () => {
  describe('formatTimestamp', () => {
    it('mengembalikan string timestamp', () => {
      const hasil = formatTimestamp(new Date('2026-11-04T10:30:15+07:00'));
      expect(typeof hasil).toBe('string');
      expect(hasil.length).toBeGreaterThan(5);
    });
  });

  describe('formatTanggal', () => {
    it('mengubah YYYY-MM-DD menjadi format Indonesia', () => {
      const hasil = formatTanggal('2026-11-04');
      expect(hasil).toMatch(/November/);
      expect(hasil).toMatch(/2026/);
    });
  });

  describe('sekarangWIB', () => {
    it('mengembalikan objek tanggal dan jam', () => {
      const hasil = sekarangWIB();
      expect(hasil).toHaveProperty('tanggal');
      expect(hasil).toHaveProperty('jam');
      expect(hasil.tanggal).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(hasil.jam).toMatch(/^\d{2}:\d{2}$/);
    });
  });

  describe('sudahLewat', () => {
    it('true jika waktu sudah lewat', () => {
      expect(sudahLewat('2020-01-01', '00:00')).toBe(true);
    });

    it('false jika waktu masih akan datang', () => {
      expect(sudahLewat('2099-12-31', '23:59')).toBe(false);
    });
  });

  describe('jadwalKeDate', () => {
    it('mengubah tanggal + jam menjadi Date', () => {
      const d = jadwalKeDate('2026-11-04', '20:00');
      expect(d).toBeInstanceOf(Date);
      expect(Number.isNaN(d.getTime())).toBe(false);
    });
  });

  describe('hitungIngatkanPada', () => {
    it('mengurangi N menit dari jadwal', () => {
      const hasil = hitungIngatkanPada('2026-11-04', '20:00', 15);
      const jadwal = jadwalKeDate('2026-11-04', '20:00');
      const selisih = (jadwal.getTime() - hasil.getTime()) / 60000;
      expect(selisih).toBe(15);
    });

    it('0 menit sama dengan jadwal', () => {
      const hasil = hitungIngatkanPada('2026-11-04', '20:00', 0);
      const jadwal = jadwalKeDate('2026-11-04', '20:00');
      expect(hasil.getTime()).toBe(jadwal.getTime());
    });
  });
});