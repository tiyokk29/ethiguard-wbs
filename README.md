# EthiGuard WBS

Sistem demonstrasi pengaduan pelanggaran etika profesi. Isi laporan dan identitas rahasia dienkripsi di server menggunakan AES-256-GCM sebelum disimpan ke SQLite melalui Prisma.

## Persyaratan

- Node.js 22.18 atau lebih baru
- npm

## Menjalankan secara lokal

1. Pasang dependensi:

   ```powershell
   npm install
   ```

2. Salin template environment:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Buat dua kunci 32-byte yang berbeda untuk `ENCRYPTION_MASTER_KEY` dan `SESSION_SECRET`, lalu buat kata sandi admin awal yang unik:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   node -e "console.log(require('node:crypto').randomBytes(24).toString('base64url'))"
   ```

   Jalankan perintah pertama dua kali dan isi hasil yang berbeda ke dua variabel kunci di `.env`. Isi hasil perintah kedua ke `ADMIN_INITIAL_PASSWORD` di `.env`; kata sandi harus memiliki minimal 16 karakter dan maksimal 72 byte UTF-8. Jangan masukkan rahasia ke source control dan simpan cadangan kunci enkripsi yang terlindungi. Kehilangan kunci enkripsi membuat data lama tidak dapat didekripsi.

4. Bentuk database SQLite dan generate Prisma Client:

   ```powershell
   npx prisma generate
   npx prisma db push
   ```

   Lokasi database mengikuti `DATABASE_URL` pada `.env` (template menggunakan `file:./prisma/dev.db`). Koneksi Prisma memakai `@prisma/adapter-libsql` dan `@libsql/client`.

5. Buat akun investigator demo:

   ```powershell
   npx prisma db seed
   ```

   Nama pengguna awal adalah `admin`; gunakan nilai `ADMIN_INITIAL_PASSWORD` dari `.env` sebagai kata sandi. Seed akan menolak berjalan jika kata sandi awal belum diatur atau di luar batas panjang, dan menjalankan seed lagi akan mengatur ulang kata sandi ke nilai tersebut. Jangan gunakan kata sandi yang sama pada lingkungan bersama.

6. Jalankan benchmark AES-256-GCM:

   ```powershell
   npm run benchmark
   ```

   Script mengukur rata-rata 10 iterasi untuk laporan 100, 500, 1.000, dan 2.500 kata, lalu mencetak tabel Markdown dan hasil uji manipulasi ciphertext.

7. Jalankan aplikasi:

   ```powershell
   npm run dev
   ```

   Buka `http://localhost:3000`.

## Alur aplikasi

- `/` — informasi perlindungan dan pintasan ke laporan/pelacakan.
- `/lapor` — kirim laporan anonim penuh atau rahasia dengan nama/email opsional.
- `/lacak` — cari status dan tanggapan investigator memakai kode `WBS-XXXX-XXXX`.
- `/admin/login` — masuk sebagai investigator.
- `/admin` — statistik dan daftar laporan.
- `/admin/reports/[id]` — detail laporan, perubahan status/catatan, dan inspector kriptografi.

## Pemeriksaan

```powershell
npm test
npm run typecheck
npm run build
```

## Catatan keamanan

- `ENCRYPTION_MASTER_KEY` hanya digunakan oleh modul server. Setiap field sensitif memakai IV acak 12-byte dan Auth Tag GCM; payload disimpan sebagai `ivHex:authTagHex:cipherTextHex`. AAD mengikat ciphertext ke ID laporan dan nama field sehingga payload tidak dapat dipindah antar-field/laporan tanpa gagal diverifikasi.
- Ciphertext dari versi sebelum pengikatan AAD tidak kompatibel dengan versi ini. Buat salinan cadangan dan lakukan migrasi terkontrol sebelum memakai kembali database lama; jangan menurunkan pemeriksaan integritas untuk membaca ciphertext tersebut.
- `SESSION_SECRET` adalah kunci HMAC terpisah. Cookie sesi bertanda tangan memakai `HttpOnly`, `SameSite=Lax`, dan `Secure` ketika `NODE_ENV=production`; route admin memvalidasi sesi di server.
- Kode tiket adalah kredensial untuk melihat status dan catatan balasan. Simpan kode secara pribadi.
- Prototype ini ditujukan untuk demonstrasi lokal dan pengujian penelitian, bukan deployment publik. Deployment bersama memerlukan TLS, pembatasan percobaan yang persisten, rotasi/backup kunci, pengelolaan rahasia, logging dan pemantauan, serta tinjauan keamanan operasional.
- Mode anonim menghilangkan identitas dari formulir dan penyimpanan aplikasi, tetapi tidak menyembunyikan metadata jaringan atau browser dari infrastruktur yang menjalankan situs.
