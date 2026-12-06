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


---

# Dokumentasi Pengujian Keamanan — PAW-Project-IngatinBot (Week 12)

## Ringkasan Progres
| Langkah | Topik | Status |
|---|---|---|
| 1 | Validasi Input Server-Side | Selesai diuji |
| 2 | Sanitasi Input | Belum |
| 3 | HTML Escaping | Belum |
| 4 | SQL Injection | Belum |
| 5 | XSS | Belum |

> Catatan: kerentanan yang ditemukan didokumentasikan lebih dulu lewat screenshot. Perbaikan dilakukan setelah seluruh pengujian selesai.

---

## Langkah 1 — Validasi Input Server-Side

**Cara pengujian:** request dikirim langsung ke API lewat konsol browser (`fetch`) agar validasi di sisi frontend terlewati, sehingga yang diuji adalah validasi backend.

### Hasil Pengujian
| No | Skenario | Input | Status | Hasil |
|---|---|---|---|---|
| 1 | Angka tidak valid | `harga: "abc"` | 400 | Aman, ditolak |
| 2 | Field wajib kosong | `judul: ""` | 400 | Aman, ditolak |
| 3 | Body kosong | `{}` | 400 | Aman, ditolak |
| 4 | Tipe data salah | `judul: {a:1}` | 201 | **Rentan** — tersimpan sebagai `[object Object]` |
| 5 | Teks sangat panjang | `judul` 5000 karakter | 500 | **Rentan** — tidak ada validasi panjang |
| 6 | Tanggal tidak ada di kalender | `2027-02-31` | 500 | **Rentan** — lolos validasi backend, error database bocor |

### Screenshot
**1. Angka tidak valid (harga "abc")**
![Skenario 1](tugas/screenshots/01-validasi-1.png)

**2. Judul kosong**
![Skenario 2](tugas/screenshots/01-validasi-2.png)

**3. Body kosong**
![Skenario 3](tugas/screenshots/01-validasi-3.png)

**4. Tipe data salah (judul berupa objek)**
![Skenario 4](tugas/screenshots/01-validasi-4.png)

**5. Teks sangat panjang (5000 karakter)**
![Skenario 5](tugas/screenshots/01-validasi-5.png)

**6. Tanggal tidak ada di kalender (2027-02-31)**
![Skenario 6](tugas/screenshots/01-validasi-6.png)

### Analisis
Validasi backend saat ini hanya memeriksa field wajib, format dengan regex, dan angka. Tipe data, panjang teks, dan keberadaan tanggal di kalender belum divalidasi. Akibatnya input tidak valid sampai ke database dan menghasilkan data sampah (status 201) atau error internal (status 500) yang seharusnya berupa penolakan 400 dengan pesan yang jelas.


---

## Langkah 2 — Sanitasi Input

**Cara pengujian:** judul aktivitas dikirim langsung ke `POST /api/aktivitas` lewat konsol browser, lalu nilai yang dikirim (sebelum) dibandingkan dengan nilai yang tersimpan (sesudah).

### Hasil Pengujian
| No | Skenario | Sebelum (dikirim) | Sesudah (tersimpan) | Hasil |
|---|---|---|---|---|
| A | Spasi depan & belakang | `"   Kiki Ramadan   "` | `"Kiki Ramadan"` | Dibersihkan (`trim`) |
| B | Spasi berlebih di tengah | `"Kiki      Ramadan"` | `"Kiki      Ramadan"` | Tidak dirapikan |
| C | Simbol HTML | `"<b>tes</b>"` | `"<b>tes</b>"` | Tersimpan mentah |
| D | Karakter kontrol | `"Tes\tbaris\nbaru"` | `"Tes\tbaris\nbaru"` | Tidak dibersihkan |

### Screenshot
**A. Spasi depan & belakang**
![Sanitasi A](tugas/screenshots/02-sanitasi-A.png)

**B. Spasi berlebih di tengah**
![Sanitasi B](tugas/screenshots/02-sanitasi-B.png)

**C. Simbol HTML**
![Sanitasi C](tugas/screenshots/02-sanitasi-C.png)

**D. Karakter kontrol**
![Sanitasi D](tugas/screenshots/02-sanitasi-D.png)

**Tampilan di halaman (UI)** — judul `<b>tes</b>` tampil sebagai teks biasa, bukan dieksekusi sebagai HTML.
![Sanitasi UI](tugas/screenshots/02-sanitasi-ui.png)

### Analisis
Backend hanya melakukan `trim()` sehingga spasi di awal dan akhir dibersihkan (skenario A). Spasi berlebih di tengah, simbol HTML (`<b>`), dan karakter kontrol (tab, newline) tetap tersimpan apa adanya di database (skenario B, C, D). Di halaman, teks `<b>tes</b>` tampil sebagai teks biasa karena frontend meng-escape output dengan fungsi `esc()`, sehingga tampilan aman. Namun data mentah di database tetap berisiko jika suatu saat dirender tanpa escape (misalnya lewat `<%- %>`).
