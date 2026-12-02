# PAW-Project-IngatinBot

Web pengingat aktivitas dengan notifikasi Telegram. Express.js + EJS + MVC + PostgreSQL (Sequelize).

## Menjalankan
1. Buat database PostgreSQL bernama `ingatinbot`.
2. Salin `.env.example` menjadi `.env`, lalu isi password database.
3. Jalankan:
```bash
npm install
npm start
```
Buka http://localhost:5173. Tabel dan data awal dibuat otomatis saat server pertama kali jalan.

## Endpoint
| Method | Path | Keterangan |
|---|---|---|
| GET | /api/status | Status aplikasi |
| GET | /api/produk | Semua produk dari database |
| GET | /api/produk/:id | Detail produk |
| POST | /api/produk | Tambah produk |
| PUT | /api/produk/:id | Ubah produk |
| DELETE | /api/produk/:id | Hapus produk |
| GET | /api/aktivitas | Semua aktivitas |
| GET | /api/aktivitas/:id | Detail aktivitas |
| POST | /api/aktivitas | Tambah aktivitas (judul, tanggal, jam) |
| PUT | /api/aktivitas/:id | Ubah aktivitas |
| DELETE | /api/aktivitas/:id | Hapus aktivitas |

## Struktur
`config/` konfigurasi dan koneksi database · `models/` model Sequelize · `middlewares/` logger dan error handler · `controllers/` logika request · `routes/` endpoint · `views/` template EJS · `utils/` validator, seeder, dan fungsi bantu


# Dokumentasi Hasil Pengujian — PAW-Project-IngatinBot (Week 11)

## Ringkasan Pengujian
- **Unit Testing (`npm run test:unit`)**: Seluruh unit test berjalan dan lulus.
- **Integration Testing (`npm run test:integration`)**: Seluruh integration test endpoint API berjalan dan lulus.
- **Code Coverage (`npm run test:coverage`)**: Statements & Lines mencapai **97.66%** (24 test files / 94 tests lulus).

---

## Screenshot 1 — Unit Testing
![Unit Testing](./unit-test.png)

## Screenshot 2 — Integration Testing
![Integration Testing](./integration-test.png)

## Screenshot 3 — Code Coverage
![Code Coverage](./coverage-report.png)