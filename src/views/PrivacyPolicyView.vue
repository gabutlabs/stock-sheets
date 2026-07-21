<script setup lang="ts">
import { ArrowLeft, Database, ExternalLink, PackageCheck, ShieldCheck } from '@lucide/vue'

import ThemeToggle from '@/components/layout/ThemeToggle.vue'
import { PRIVACY_POLICY_URLS } from '@/constants/privacy'
</script>

<template>
  <main class="min-h-screen bg-muted/35">
    <header class="border-b border-border bg-background">
      <div class="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <RouterLink
          :to="{ name: 'login' }"
          class="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span class="grid size-10 place-items-center rounded-xl bg-foreground text-background">
            <PackageCheck class="size-5" aria-hidden="true" />
          </span>
          <div>
            <p class="font-semibold tracking-tight">Stock Sheets</p>
            <p class="text-xs text-muted-foreground">Buku stok berbasis Google Sheets</p>
          </div>
        </RouterLink>
        <ThemeToggle compact />
      </div>
    </header>

    <article class="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
      <RouterLink
        :to="{ name: 'login' }"
        class="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft class="size-4" aria-hidden="true" />
        Kembali ke aplikasi
      </RouterLink>

      <div class="mt-8 border-b border-border pb-8">
        <span
          class="grid size-11 place-items-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
        >
          <ShieldCheck class="size-5" aria-hidden="true" />
        </span>
        <p
          class="mt-6 text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-300"
        >
          Transparansi penggunaan data
        </p>
        <h1 class="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Kebijakan Privasi</h1>
        <p class="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
          Berlaku mulai 20 Juli 2026. Kebijakan ini menjelaskan cara Stock Sheets mengakses,
          menggunakan, dan menyimpan data ketika Anda menggunakan login Google serta Google
          Spreadsheet.
        </p>
      </div>

      <div class="grid gap-10 py-9 text-sm leading-7 text-muted-foreground">
        <section aria-labelledby="privacy-summary">
          <h2 id="privacy-summary" class="text-xl font-semibold tracking-tight text-foreground">
            Ringkasan
          </h2>
          <p class="mt-3">
            Stock Sheets tidak memiliki server aplikasi atau basis data milik pengembang. Kami tidak
            mengumpulkan, menerima, atau menyimpan data Google Anda pada server kami. Aplikasi
            berjalan di browser dan berkomunikasi langsung dengan layanan Google atas tindakan Anda.
          </p>
          <p class="mt-3">
            Kami tidak menggunakan layanan analitik, pelacak iklan, atau penjualan data. Data Anda
            tidak digunakan untuk periklanan, pembuatan profil, penentuan kelayakan kredit, maupun
            pelatihan model kecerdasan buatan.
          </p>
        </section>

        <section aria-labelledby="privacy-access">
          <h2 id="privacy-access" class="text-xl font-semibold tracking-tight text-foreground">
            Data Google yang diakses
          </h2>
          <p class="mt-3">Aplikasi hanya mengakses data yang diperlukan untuk fitur berikut:</p>
          <ul class="mt-3 grid gap-2 pl-5 marker:text-foreground">
            <li class="list-disc">
              Identitas dasar Google berupa ID akun, nama, dan email untuk masuk serta memastikan
              ruang kerja dikaitkan dengan akun yang benar.
            </li>
            <li class="list-disc">
              File Google Spreadsheet yang dibuat atau secara eksplisit diberikan kepada Stock
              Sheets melalui izin <code class="text-foreground">drive.file</code>.
            </li>
            <li class="list-disc">
              Produk, transaksi stok, dan metadata yang Anda masukkan sendiri ke spreadsheet untuk
              menjalankan fitur buku stok.
            </li>
          </ul>
        </section>

        <section aria-labelledby="privacy-use">
          <h2 id="privacy-use" class="text-xl font-semibold tracking-tight text-foreground">
            Cara data digunakan
          </h2>
          <p class="mt-3">
            Data hanya digunakan untuk login, menemukan atau membuat spreadsheet aplikasi,
            menampilkan data inventori, serta menjalankan operasi produk dan pergerakan stok yang
            Anda minta. Tidak ada manusia dari pihak pengembang yang membaca isi spreadsheet Anda.
          </p>
          <p class="mt-3">
            Penggunaan informasi yang diterima dari Google API akan mematuhi
            <a
              :href="PRIVACY_POLICY_URLS.googleUserDataPolicy"
              target="_blank"
              rel="noopener noreferrer"
              class="font-medium text-foreground underline underline-offset-4"
            >
              Kebijakan Data Pengguna Layanan Google API
              <ExternalLink class="ml-1 inline size-3.5" aria-hidden="true" /> </a
            >, termasuk persyaratan Penggunaan Terbatas.
          </p>
        </section>

        <section aria-labelledby="privacy-browser-storage">
          <div class="flex items-center gap-3">
            <span class="grid size-9 place-items-center rounded-lg bg-muted text-foreground">
              <Database class="size-4" aria-hidden="true" />
            </span>
            <h2
              id="privacy-browser-storage"
              class="text-xl font-semibold tracking-tight text-foreground"
            >
              Penyimpanan di browser
            </h2>
          </div>
          <p class="mt-3">
            Penyimpanan berikut terjadi hanya pada browser dan perangkat Anda, bukan pada server
            pengembang:
          </p>
          <ul class="mt-3 grid gap-2 pl-5 marker:text-foreground">
            <li class="list-disc">
              <code class="text-foreground">sessionStorage</code>: token akses Google, cakupan izin,
              dan waktu kedaluwarsa. Data ini hilang ketika tab ditutup, sesi berakhir, atau Anda
              keluar dari akun.
            </li>
            <li class="list-disc">
              <code class="text-foreground">localStorage</code>: profil dasar Google, ID pemilik,
              ID, nama, tautan spreadsheet, dan preferensi tema. Data ini membantu memulihkan ruang
              kerja dan memastikan spreadsheet tidak tertukar dengan akun lain.
            </li>
            <li class="list-disc">
              Isi produk dan transaksi stok tidak disalin ke penyimpanan browser; sumber datanya
              tetap spreadsheet pada Google Drive Anda.
            </li>
          </ul>
        </section>

        <section aria-labelledby="privacy-sharing">
          <h2 id="privacy-sharing" class="text-xl font-semibold tracking-tight text-foreground">
            Pembagian dan penjualan data
          </h2>
          <p class="mt-3">
            Kami tidak menjual, menyewakan, membagikan, atau mentransfer data Google Anda kepada
            pihak ketiga. Komunikasi data hanya terjadi antara browser Anda dan layanan Google yang
            dibutuhkan untuk menjalankan fitur yang Anda pilih.
          </p>
        </section>

        <section aria-labelledby="privacy-retention">
          <h2 id="privacy-retention" class="text-xl font-semibold tracking-tight text-foreground">
            Retensi dan penghapusan
          </h2>
          <ul class="mt-3 grid gap-2 pl-5 marker:text-foreground">
            <li class="list-disc">
              Keluar dari akun akan menghapus token, profil, serta metadata ruang kerja dari
              penyimpanan aplikasi dan meminta Google mencabut token yang masih berlaku.
            </li>
            <li class="list-disc">
              Preferensi tema dapat tetap tersimpan dan dapat dihapus melalui pengaturan data situs
              pada browser.
            </li>
            <li class="list-disc">
              Spreadsheet dan isinya tetap berada pada Google Drive sampai Anda menghapusnya
              sendiri.
            </li>
            <li class="list-disc">
              Anda dapat meninjau atau mencabut akses Stock Sheets melalui
              <a
                :href="PRIVACY_POLICY_URLS.googleAccountPermissions"
                target="_blank"
                rel="noopener noreferrer"
                class="font-medium text-foreground underline underline-offset-4"
              >
                halaman izin Akun Google
                <ExternalLink class="ml-1 inline size-3.5" aria-hidden="true" /> </a
              >.
            </li>
          </ul>
        </section>

        <section aria-labelledby="privacy-security">
          <h2 id="privacy-security" class="text-xl font-semibold tracking-tight text-foreground">
            Keamanan
          </h2>
          <p class="mt-3">
            Aplikasi menggunakan HTTPS pada lingkungan produksi, izin Google dengan cakupan minimum,
            pembatasan sumber koneksi, dan token berumur pendek. Karena aplikasi berjalan di
            browser, keamanan perangkat serta browser Anda juga memengaruhi perlindungan data lokal.
          </p>
        </section>

        <section aria-labelledby="privacy-changes">
          <h2 id="privacy-changes" class="text-xl font-semibold tracking-tight text-foreground">
            Perubahan kebijakan dan kontak
          </h2>
          <p class="mt-3">
            Kebijakan ini akan diperbarui apabila cara aplikasi mengakses atau menggunakan data
            berubah. Untuk pertanyaan privasi atau permintaan bantuan, gunakan alamat dukungan yang
            tercantum pada layar persetujuan Google OAuth Stock Sheets.
          </p>
        </section>
      </div>
    </article>
  </main>
</template>
