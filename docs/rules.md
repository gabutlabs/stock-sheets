# Rules

1. Jangan pernah membaca file `.env`. Hanya file `.env.example` yang boleh dibaca.
2. Ikuti struktur yang sudah ada dan jangan mengubah kode tanpa perintah apa pun.
3. Selalu utamakan best practice, konsistensi, keterbacaan, keamanan, dan kemudahan pemeliharaan.

## Arsitektur API dan State Management

1. Karena proyek menggunakan Pinia, letakkan logic dan pengelolaan state yang berkaitan dengan API di Pinia store yang sesuai.
2. Semua API caller harus diletakkan di dalam folder `api`. Komponen, halaman, dan composable tidak boleh memanggil endpoint secara langsung.
3. Semua base URL, endpoint, dan URL eksternal yang diizinkan harus didefinisikan melalui constant dan masuk ke whitelist. Hindari hardcoded URL yang tersebar di source code.
4. Pisahkan tanggung jawab dengan jelas:
   - Folder `api` menangani request dan response API.
   - Pinia menangani state, loading, error, caching, dan orchestration logic.
   - Komponen hanya menangani presentasi dan interaksi pengguna.
5. Gunakan tipe data yang jelas untuk request, response, state, dan error. Hindari `any` kecuali benar-benar diperlukan dan disertai alasan.
6. Normalisasi penanganan error API dan tampilkan pesan yang aman serta mudah dipahami tanpa membocorkan detail internal.

## Komponen UI dan Styling

1. Usahakan setiap komponen bersifat reusable, memiliki satu tanggung jawab yang jelas, dan tidak bergantung secara tidak perlu pada halaman tertentu.
2. Pecah komponen yang besar atau kompleks menjadi komponen-komponen kecil berdasarkan tanggung jawab, perilaku, dan bagian UI yang dapat digunakan kembali.
3. Jangan memecah komponen secara berlebihan. Pertahankan logic dan markup sederhana dalam satu komponen jika pemisahan tidak meningkatkan keterbacaan, pengujian, atau penggunaan ulang.
4. Gunakan props, events, slots, dan composable dengan kontrak yang jelas. Hindari coupling langsung antarkomponen dan prop drilling yang berlebihan.
5. Gunakan Tailwind CSS sebagai pendekatan utama untuk styling. Pelajari dan ikuti konfigurasi, versi, design token, breakpoint, serta pola utility yang digunakan proyek sebelum membuat style baru.
6. Gunakan komponen shadcn-vue sebagai fondasi UI jika komponen yang dibutuhkan tersedia. Sesuaikan melalui API, variant, dan design token yang disediakan tanpa menduplikasi atau mengubah source komponen dasar secara sembarangan.
7. Hindari arbitrary value, inline style, CSS duplikat, dan class berulang jika dapat digantikan oleh design token, utility standar, variant, atau komponen reusable.
8. Pastikan komponen responsif, accessible, keyboard-friendly, dan memiliki state visual yang jelas untuk loading, disabled, error, empty, hover, dan focus.
9. Pertahankan konsistensi warna, spacing, typography, radius, icon, dan pola interaksi di seluruh aplikasi.
10. Gunakan Lucide Vue untuk seluruh ikon UI. Pilih ikon berdasarkan makna yang paling sesuai, gunakan ukuran dan ketebalan garis yang konsisten, serta jangan mencampur library ikon lain tanpa kebutuhan dan perintah yang jelas.

## Concurrency dan Konsistensi Data

1. Hindari race condition pada setiap proses asynchronous.
2. Batalkan atau abaikan stale request ketika request baru menggantikannya.
3. Cegah duplicate submission dan request ganda dengan loading guard, request deduplication, debounce, throttle, atau idempotency key sesuai kebutuhan.
4. Pastikan response lama tidak menimpa state yang lebih baru. Gunakan request ID, timestamp, abort controller, atau mekanisme lain yang sesuai.
5. Selalu bersihkan loading state dan resource asynchronous dengan `finally` atau lifecycle cleanup yang tepat.

## Keamanan

1. Jangan menyimpan credential, token, API key, password, secret, atau data sensitif di source code, repository, log, URL, maupun client storage tanpa penilaian risiko keamanan yang jelas.
2. Jangan pernah melakukan commit terhadap credential atau secret. Gunakan environment variable dan secret manager yang sesuai; dokumentasikan hanya nama variabelnya di `.env.example` tanpa nilai rahasia.
3. Jangan mencetak token, credential, payload sensitif, atau response sensitif ke console dan log.
4. Validasi dan sanitasi seluruh input dari pengguna maupun data eksternal sebelum digunakan.
5. Terapkan prinsip least privilege dan hanya kirim data yang benar-benar dibutuhkan.
6. Jangan mengekspos pesan error internal, stack trace, konfigurasi, atau detail infrastruktur kepada pengguna.

## Kualitas Perubahan

1. Jangan mengubah public API, struktur data, dependency, atau perilaku yang sudah ada tanpa perintah atau kebutuhan yang jelas.
2. Buat perubahan sekecil dan sefokus mungkin. Hindari refactor yang tidak berkaitan dengan tugas.
3. Jangan menambahkan dependency baru jika kebutuhan dapat dipenuhi dengan utilitas atau dependency yang sudah tersedia.
4. Ikuti pola penamaan, struktur folder, formatting, linting, typing, dan testing yang sudah digunakan proyek.
5. Tambahkan atau perbarui test untuk perubahan logic penting, terutama API, Pinia store, error handling, dan proses asynchronous.
6. Pastikan lint, type-check, dan test yang relevan lulus sebelum perubahan dinyatakan selesai.
7. Pertahankan backward compatibility kecuali perubahan breaking memang diperintahkan.
