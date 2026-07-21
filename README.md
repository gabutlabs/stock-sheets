# Stock Sheets

Buku stok sederhana berbasis Google Sheets untuk UMKM. Tidak ada database tambahan: produk dan
seluruh pergerakan stok tersimpan di spreadsheet milik pengguna.

![Stock Sheets login](docs/screenshots/login.png)

## Kenapa Stock Sheets?

- **Tanpa database** — Google Sheets menjadi media penyimpanan dan ledger stok.
- **Data tetap milik pengguna** — aplikasi hanya mengakses spreadsheet yang dibuat atau dipilih
  melalui aplikasi.
- **Mudah diaudit** — stok dihitung dari riwayat barang masuk dan keluar, bukan angka yang ditimpa.
- **Sumber terbuka** — bebas dipelajari, dikembangkan, dan digunakan sebagai fondasi kebutuhan
  UMKM.

## Fitur

- Login dan reconnect menggunakan Google OAuth.
- CRUD master produk.
- Pencatatan stok masuk dan stok keluar.
- Preview stok sebelum dan sesudah transaksi.
- Pencegahan stok keluar melebihi stok tersedia.
- Riwayat transaksi dengan filter harian, mingguan, bulanan, dan rentang custom.
- Ringkasan produk aktif, barang hampir habis, dan mutasi hari ini.
- Tombol langsung untuk membuka spreadsheet pengguna.

## Cara Kerja

```text
Browser
   │
   ▼
Google OAuth
   │
   ▼
Google Sheets API
   │
   ▼
Spreadsheet pengguna
```

1. Pengguna login menggunakan akun Google.
2. Aplikasi meminta akses minimum `drive.file` ketika spreadsheet akan digunakan.
3. Aplikasi mencari atau membuat spreadsheet khusus Stock Sheets.
4. Produk disimpan sebagai master data dan transaksi stok ditambahkan sebagai ledger append-only.
5. Stok saat ini dihitung dengan rumus `total masuk - total keluar`.

## Struktur Spreadsheet

| Sheet | Fungsi |
| --- | --- |
| `Products` | Master produk, satuan, dan batas stok minimum |
| `StockMovements` | Ledger seluruh transaksi masuk dan keluar |
| `StockSnapshots` | Tempat cache stok jika nantinya diperlukan |
| `AppMetadata` | Versi skema dan metadata aplikasi |

`StockMovements` adalah sumber kebenaran. Setiap transaksi memiliki ID, idempotency key, produk,
jenis, jumlah, catatan, status, pengguna, dan waktu pencatatan.

## Arsitektur

```text
src/
├── api/          # Komunikasi Google OAuth, Drive, dan Sheets API
├── components/   # Komponen presentasi dan interaksi
├── constants/    # Endpoint serta definisi sheet yang diizinkan
├── lib/          # Utilitas murni
├── router/       # Routing dan penjagaan sesi
├── stores/       # State, loading, error, concurrency, dan orchestration Pinia
├── types/        # Kontrak TypeScript
└── views/        # Login dan workspace utama
```

Komponen tidak memanggil Google API secara langsung. API caller berada di `src/api`, sedangkan
state asynchronous dan aturan bisnis dikelola oleh Pinia store.

## Menjalankan dalam 5 Menit

Persyaratan:

- Node.js `^22.18.0` atau `>=24.12.0`
- Proyek Google Cloud dengan Google Drive API dan Google Sheets API aktif

```sh
npm install
cp .env.example .env
npm run dev
```

Buka `http://localhost:3000`.

Isi `.env` dengan OAuth Client ID milik Anda:

```env
VITE_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

Jangan pernah menambahkan client secret ke aplikasi frontend atau repository.

## Konfigurasi Google Cloud

1. Buat atau pilih project di Google Cloud Console.
2. Aktifkan **Google Drive API** dan **Google Sheets API**.
3. Konfigurasikan OAuth consent screen.
4. Buat OAuth Client ID bertipe **Web application**.
5. Tambahkan `http://localhost:3000` sebagai Authorized JavaScript origin.
6. Untuk deployment, tambahkan domain produksi sebagai Authorized JavaScript origin.

Untuk verifikasi aplikasi Google OAuth, gunakan halaman publik berikut sebagai URL kebijakan
privasi pada layar persetujuan:

```text
https://domain-produksi-anda/privacy
```

Pastikan domain tersebut sudah diverifikasi kepemilikannya dan alamat dukungan pada Google Cloud
Console tetap aktif.

Aplikasi memakai scope `drive.file`, sehingga akses dibatasi ke file yang dibuat atau secara
eksplisit diberikan kepada aplikasi.

## Perintah

```sh
npm run dev             # Server pengembangan
npm run build           # Type-check dan production build
npm run test:unit -- --run
npm run format
```

## Penerapan

Bangun aplikasi dengan `npm run build`, lalu terapkan hasilnya sebagai aplikasi satu halaman.
Pastikan platform mengarahkan rute cadangan ke `index.html` dan domain produksi sudah terdaftar di
daftar asal JavaScript yang diizinkan pada Google OAuth.

Variabel lingkungan produksi yang dibutuhkan:

```text
VITE_GOOGLE_CLIENT_ID
```

## Keamanan dan Sesi

- Access token Google disimpan di `sessionStorage`, bukan `localStorage`.
- Profil dan identifier spreadsheet disimpan untuk memulihkan workspace setelah reconnect.
- URL Google API dibatasi melalui allowlist.
- Response lama diabaikan atau dibatalkan untuk mencegah race condition.
- Mutasi stok menggunakan ledger append-only dan idempotency key.

## Berkontribusi

Lihat [CONTRIBUTING.md](CONTRIBUTING.md) untuk cara menyiapkan perubahan dan standar kualitas.

## Lisensi

Dirilis dengan [MIT License](LICENSE).
