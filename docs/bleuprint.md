# Blueprint Aplikasi Stock Sheets

## Tujuan

Aplikasi memungkinkan customer mengelola produk, stok, barang masuk, dan mutasi melalui antarmuka web dengan dashboard sebagai halaman utama. Customer masuk menggunakan Google OAuth, lalu aplikasi menggunakan Google Spreadsheet sebagai media penyimpanan dan ledger persediaan.

## Flow Utama

```mermaid
flowchart TD
    A([Customer]) --> B[/Login dengan Google OAuth/]
    B --> C[Proses login]
    C --> D{Login berhasil?}
    D -- Tidak --> E[Tampilkan kegagalan login]
    E --> B
    D -- Ya --> F{Spreadsheet tersedia?}
    F -- Tidak --> G[/Buat spreadsheet/]
    G --> H[Inisialisasi struktur spreadsheet]
    H --> I[Dashboard]
    F -- Ya --> I
    I --> K[CRUD produk dan stok]
    I --> L[Barang masuk dan mutasi stok]
    K --> J[(Simpan ke spreadsheet)]
    L --> J
    J --> M[Hitung ulang stok dari transaksi]
    M --> I
```

## Detail Alur

### 1. Login dengan Google OAuth

1. Customer memilih aksi login dengan Google.
2. Aplikasi memulai Google OAuth dengan scope minimum yang diperlukan.
3. Selama proses login, UI menampilkan loading dan mencegah permintaan login ganda.
4. Jika login gagal atau dibatalkan:
   - Loading dihentikan.
   - Pesan error yang aman ditampilkan.
   - Customer dapat mencoba login kembali.
5. Jika login berhasil:
   - Aplikasi menyimpan state autentikasi melalui Pinia.
   - Aplikasi melanjutkan ke pengecekan spreadsheet.

### 2. Pengecekan Spreadsheet

1. Aplikasi memeriksa apakah workspace customer sudah memiliki spreadsheet bersama yang digunakan oleh aplikasi.
2. Pengecekan harus menggunakan workspace ID dan spreadsheet ID yang stabil, tidak hanya mengandalkan nama file atau akun user yang sedang login.
3. Jika spreadsheet ditemukan, identifier spreadsheet disimpan pada state yang sesuai dan customer diarahkan ke dashboard.
4. Jika spreadsheet belum ditemukan, aplikasi melanjutkan ke proses pembuatan spreadsheet.
5. Jika pengecekan gagal karena masalah izin, jaringan, atau API, jangan menganggap spreadsheet tidak ada. Tampilkan error dan sediakan aksi retry.
6. Pastikan user yang login merupakan anggota workspace dan memiliki izin yang sesuai sebelum memberikan akses ke data.

### 3. Pembuatan Spreadsheet

1. Aplikasi membuat spreadsheet baru untuk customer.
2. Aplikasi menginisialisasi sheet, header, dan struktur data produk yang dibutuhkan.
3. Proses harus idempotent agar retry tidak membuat spreadsheet ganda.
4. Setelah berhasil, identifier spreadsheet disimpan melalui Pinia dan flow dilanjutkan ke dashboard.
5. Jika proses gagal, tampilkan error dan sediakan aksi retry tanpa kehilangan session login.
6. Pembuatan spreadsheet bersama hanya boleh dilakukan oleh role yang berwenang. Spreadsheet kemudian dibagikan kepada anggota workspace sesuai hak aksesnya.

### 4. CRUD Produk

Customer dapat melakukan operasi berikut:

- Create: menambahkan produk baru ke spreadsheet.
- Read: mengambil dan menampilkan daftar produk dari spreadsheet.
- Update: memperbarui produk yang sudah ada.
- Delete: menghapus produk dengan konfirmasi pengguna.

Setiap operasi harus memiliki state `idle`, `loading`, `success`, dan `error`. Setelah mutasi berhasil, state lokal harus disinkronkan dengan data spreadsheet tanpa membuat request ganda atau membiarkan response lama menimpa data terbaru.

Skema kolom produk ditetapkan pada tahap implementasi berdasarkan kebutuhan bisnis. Setiap record harus memiliki identifier unik dan stabil agar update serta delete tidak bergantung pada posisi baris semata.

### 5. Dashboard

Setelah spreadsheet siap, customer diarahkan ke halaman dashboard. Dashboard menjadi halaman utama untuk memantau kondisi persediaan dan mengakses seluruh fitur.

Informasi minimum pada dashboard:

- Total produk aktif.
- Total stok saat ini.
- Produk dengan stok rendah atau habis.
- Ringkasan barang masuk terbaru.
- Ringkasan mutasi stok terbaru.
- Aktivitas terbaru beserta user yang melakukan input.

Dashboard membaca data hasil kalkulasi dari Pinia store. Komponen dashboard tidak menghitung stok atau memanggil Google Sheets API secara langsung.

### 6. Pengelolaan Stok

Halaman stok menampilkan jumlah stok terkini per produk. Stok tidak boleh menjadi angka yang ditimpa langsung tanpa jejak transaksi. Setiap perubahan kuantitas harus dibuat sebagai barang masuk, mutasi, barang keluar, atau penyesuaian stok yang dapat diaudit.

Operasi yang tersedia:

- Read: melihat stok terkini dan riwayat perubahan per produk.
- Create: membuat transaksi yang menambah atau mengurangi stok.
- Update: mengoreksi transaksi melalui mekanisme koreksi yang tetap meninggalkan audit trail.
- Delete: membatalkan transaksi melalui status pembatalan atau reversal, bukan menghapus riwayat secara permanen.

### 7. Barang Masuk

Barang masuk mencatat penambahan stok untuk suatu produk. Setiap transaksi minimum memiliki:

- ID transaksi unik.
- ID produk.
- Kuantitas masuk.
- Tanggal dan waktu transaksi.
- ID atau identitas user yang melakukan input.
- Referensi atau catatan opsional.
- Status transaksi.
- Waktu pembuatan dan pembaruan.

Transaksi barang masuk bersifat append-only. Retry request harus menggunakan idempotency key yang sama agar transaksi tidak tercatat dua kali.

### 8. Mutasi Stok

Mutasi menyimpan setiap perubahan stok sebagai transaksi terpisah. Jenis mutasi minimum:

- `IN`: stok bertambah, termasuk barang masuk.
- `OUT`: stok berkurang, termasuk barang keluar.
- `ADJUSTMENT`: koreksi stok dengan alasan yang wajib diisi.
- `TRANSFER`: pemindahan stok antarlokasi jika aplikasi nantinya mendukung lebih dari satu lokasi.

Untuk transfer antarlokasi, pengurangan dari lokasi asal dan penambahan ke lokasi tujuan harus menggunakan satu ID mutasi yang sama. Jika salah satu sisi gagal, transaksi tidak boleh dianggap selesai dan harus dapat direkonsiliasi.

### 9. Kalkulasi Stok

Stok terkini merupakan nilai hasil kalkulasi dari ledger transaksi, bukan sumber data utama yang dapat diubah secara bebas.

```text
stok terkini = total IN - total OUT + total ADJUSTMENT
```

Jika terdapat stok awal, catat sebagai transaksi `IN` atau `ADJUSTMENT` awal. Transaksi berstatus batal, gagal, atau belum selesai tidak boleh masuk ke kalkulasi.

Nilai stok hasil kalkulasi boleh disimpan sebagai snapshot atau cache untuk mempercepat dashboard, tetapi harus dapat dibangun ulang dari ledger transaksi kapan saja.

## Struktur Spreadsheet

Gunakan sheet terpisah agar data master dan ledger tidak tercampur:

```text
Products          # master produk
StockMovements    # ledger seluruh perubahan stok
StockSnapshots    # cache stok terkini, opsional
AppMetadata       # versi skema dan konfigurasi spreadsheet
```

`StockMovements` menjadi sumber kebenaran untuk kalkulasi stok. Jangan menggunakan nomor baris sebagai identifier data.

## Pembagian Tanggung Jawab

### Folder `api`

Seluruh caller untuk Google OAuth, Google Drive, dan Google Sheets ditempatkan di folder `api`. Layer ini bertanggung jawab atas request, pemetaan response, dan normalisasi error. Komponen tidak boleh memanggil endpoint secara langsung.

Contoh pembagian modul:

```text
src/api/
├── auth.api.ts
├── drive.api.ts
├── spreadsheet.api.ts
├── product.api.ts
└── stock.api.ts
```

### Pinia Store

Pinia menangani orchestration logic, state, loading, error, dan sinkronisasi data.

```text
src/stores/
├── auth.ts
├── spreadsheet.ts
├── dashboard.ts
├── product.ts
└── stock.ts
```

- `auth`: session customer dan status autentikasi.
- `spreadsheet`: pengecekan, pembuatan, dan identifier spreadsheet.
- `dashboard`: ringkasan produk, stok, dan aktivitas terbaru.
- `product`: daftar produk serta operasi create, read, update, dan delete.
- `stock`: transaksi barang masuk, mutasi, ledger, dan kalkulasi stok.

### Komponen UI

Komponen hanya menangani presentasi dan interaksi pengguna. Komponen dibuat kecil dan reusable, menggunakan shadcn-vue sebagai fondasi UI, Tailwind CSS untuk styling, dan Lucide Vue untuk ikon.

Contoh pembagian komponen:

```text
src/components/
├── auth/
│   └── GoogleLoginButton.vue
├── dashboard/
│   ├── DashboardSummary.vue
│   ├── LowStockList.vue
│   └── RecentStockActivity.vue
├── product/
│   ├── ProductForm.vue
│   ├── ProductTable.vue
│   ├── ProductRow.vue
│   └── DeleteProductDialog.vue
└── stock/
    ├── StockTable.vue
    ├── StockMovementForm.vue
    ├── IncomingStockForm.vue
    └── StockHistory.vue
```

## State Flow

```text
unauthenticated
  → authenticating
  → authenticated
  → checking_spreadsheet
  → creating_spreadsheet (jika belum tersedia)
  → spreadsheet_ready
  → loading_dashboard
  → ready
```

Setiap state asynchronous dapat berakhir pada `error`, lalu kembali ke proses terkait melalui aksi retry yang eksplisit.

## Pencegahan Race Condition

1. Cegah login, pengecekan spreadsheet, pembuatan spreadsheet, dan mutasi produk berjalan ganda.
2. Gunakan request ID atau `AbortController` agar response lama tidak menimpa state terbaru.
3. Terapkan idempotency atau lock pada pembuatan spreadsheet.
4. Disable tombol submit selama request yang sama masih berlangsung.
5. Gunakan identifier record, bukan index array atau nomor baris yang mudah berubah.
6. Setelah create, update, atau delete, sinkronkan state secara deterministik melalui refetch atau optimistic update dengan rollback.

## Penggunaan Bersamaan oleh Banyak User

1. Setiap transaksi memiliki ID unik, idempotency key, user ID, dan timestamp yang konsisten.
2. Simpan perubahan stok sebagai baris transaksi baru agar input dua user tidak saling menimpa.
3. Jangan menggunakan pola read-modify-write terhadap satu sel stok tanpa concurrency guard.
4. Saat mengubah master produk atau status transaksi, gunakan revision/version check. Tolak perubahan jika data sudah diperbarui user lain dan minta data terbaru.
5. Lakukan refetch atau rekonsiliasi setelah mutasi berhasil agar seluruh user melihat hasil kalkulasi terbaru.
6. Jika operasi melibatkan beberapa penulisan, gunakan batch request atau backend dengan mekanisme lock. Jangan menandai transaksi selesai sebelum seluruh penulisan berhasil.
7. Tampilkan konflik secara eksplisit kepada user; jangan diam-diam menimpa data terbaru.
8. Simpan audit trail untuk create, correction, cancellation, dan reversal.
9. Seluruh user dalam satu workspace harus membaca dan menulis ke spreadsheet ID yang sama agar perhitungan stok menggunakan ledger bersama.
10. Simpan `createdBy`, `updatedBy`, `createdAt`, dan `updatedAt` pada data yang dapat berubah untuk kebutuhan audit.

## Keamanan

1. Minta scope OAuth paling minimum sesuai kebutuhan aplikasi.
2. Jangan menyimpan client secret, access token, refresh token, atau credential lain di source code, repository, URL, maupun log.
3. Jangan menyimpan token persisten di client storage tanpa evaluasi risiko keamanan. Utamakan mekanisme session yang aman.
4. Seluruh URL Google API dan OAuth harus berasal dari constant yang di-whitelist, bukan hardcoded di komponen.
5. Jangan menampilkan response internal, token, stack trace, atau detail sensitif pada pesan error UI.
6. Validasi data produk sebelum dikirim dan validasi kembali response sebelum memasukkannya ke state.
7. Terapkan role dan permission untuk membedakan user yang hanya boleh melihat, menginput transaksi, mengoreksi transaksi, atau mengelola workspace.

## Kriteria Selesai

- Customer dapat login dan logout menggunakan Google OAuth.
- Login gagal dapat dicoba kembali tanpa reload paksa.
- Spreadsheet yang sudah ada dapat ditemukan secara konsisten.
- Spreadsheet baru hanya dibuat ketika belum tersedia dan tidak terduplikasi saat retry.
- Customer dapat membuat, membaca, memperbarui, dan menghapus produk.
- Customer dapat melihat stok, mencatat barang masuk, dan membuat mutasi stok.
- Dashboard menampilkan ringkasan produk, stok, stok rendah, dan aktivitas terbaru.
- Perubahan produk dan transaksi stok tersimpan serta dapat dibaca kembali dari spreadsheet.
- Stok terkini dapat dihitung ulang secara akurat dari ledger transaksi.
- Input bersamaan dari user berbeda tidak saling menimpa dan tidak menghasilkan transaksi ganda.
- Loading, empty, success, dan error state tersedia pada setiap proses utama.
- Tidak ada credential atau data sensitif yang bocor ke source code, client log, maupun UI.
- Flow aman dari duplicate request dan stale response.
