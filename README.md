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
<img width="1917" height="1077" alt="image" src="https://github.com/user-attachments/assets/dd6d84ec-bcae-4cba-80df-be5a8c184ce2" />


## Screenshot 2 — Integration Testing
<img width="1261" height="878" alt="image" src="https://github.com/user-attachments/assets/ca77ec4a-11ff-4b56-9b03-9f27c50c2160" />


## Screenshot 3 — Code Coverage
<img width="1917" height="1078" alt="image" src="https://github.com/user-attachments/assets/02425fba-feed-402d-8308-50d834480b88" />
