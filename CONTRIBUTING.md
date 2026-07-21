# Berkontribusi ke Stock Sheets

Terima kasih sudah membantu membuat Stock Sheets lebih mudah digunakan UMKM.

## Sebelum Memulai

1. Buat issue atau jelaskan masalah yang ingin diselesaikan.
2. Hindari memasukkan credential, token, client secret, atau data spreadsheet asli.
3. Pertahankan perubahan tetap kecil dan fokus.

## Pengembangan

```sh
npm install
cp .env.example .env
npm run dev
```

Gunakan OAuth Client ID development Anda sendiri di `.env`.

## Struktur Perubahan

- API caller ditempatkan di `src/api`.
- State, loading, error, dan orchestration ditempatkan di Pinia store.
- Komponen hanya menangani presentasi dan interaksi.
- Gunakan TypeScript, Tailwind CSS, dan Lucide Vue sesuai pola yang sudah ada.
- Tambahkan pengujian untuk aturan bisnis dan pemetaan API baru.

## Sebelum Mengirim Permintaan Perubahan

```sh
npm run test:unit -- --run
npm run build
npx prettier --check src/
```

Permintaan perubahan sebaiknya menjelaskan:

- masalah yang diselesaikan;
- pendekatan yang digunakan;
- perubahan perilaku atau tampilan;
- langkah verifikasi;
- screenshot untuk perubahan UI.
