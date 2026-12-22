1. Product Requirements Document (PRD)
1.1 Ringkasan Eksekutif & Tujuan Penelitian
Nama Sistem: EthiGuard WBS (Whistleblowing System Etika Profesi IT)

Tujuan: Menyediakan platform web yang aman bagi karyawan atau anggota organisasi IT untuk melaporkan pelanggaran kode etik, penyalahgunaan akses sistem, atau kecurangan secara anonim/terlindungi.

Kontribusi Penelitian Jurnal: Mendemonstrasikan implementasi kriptografi simetris AES-256-GCM pada layer backend (Database-level Encryption at Rest) sehingga data sensitif (identitas pelapor dan isi laporan) tersimpan dalam bentuk ciphertext dan tidak dapat dibaca meskipun database bocor.

1.2 Target Pengguna & Peran (Role)
Pelapor (Whistleblower - Tanpa Login / Anonim):

Mengisi formulir pengaduan (bisa memilih mode Sepenuhnya Anonim atau Rahasia/Terlindungi dengan menyertakan identitas yang dienkripsi).

Menerima Kode Tiket Unik (Tracking Code) untuk memantau status laporan tanpa perlu membuat akun.

Investigator / Admin Komite Etik (Authenticated):

Login ke dashboard khusus admin.

Melihat daftar laporan masuk (secara default metadata terenkripsi didekripsi secara on-the-fly di sisi server hanya saat admin terotorisasi membukanya).

Mengubah status laporan (Menunggu Verifikasi, Sedang Diinvestigasi, Selesai, Ditolak) dan memberikan catatan tindak lanjut terenkripsi.

Mode Demo Kriptografi (Khusus Lampiran/Pengujian Jurnal):

Halaman atau tab toggle khusus di dashboard admin yang menampilkan perbandingan langsung antara Ciphertext (data mentah di database) dan Plaintext (hasil dekripsi AES-256) untuk memudahkan pengambilan screenshot pengujian jurnal.

1.3 Arsitektur Teknis & Tech Stack
Frontend: Next.js (App Router) / React + TypeScript + Tailwind CSS (tema Dark Charcoal kontras tinggi).

Backend: Next.js API Routes (Server-side Node.js).

Database: SQLite dengan Prisma ORM (ringan, mudah diuji lokal tanpa setup server database rumit, serta mudah diinspeksi untuk bukti ciphertext jurnal).

Kriptografi: Node.js native crypto module menggunakan algoritma aes-256-gcm dengan:

Key: 32-byte (256-bit) Master Key yang disimpan di .env (ENCRYPTION_MASTER_KEY).

IV (Initialization Vector): 12-byte acak unik untuk setiap field yang dienkripsi (mencegah pattern analysis).

Auth Tag: 16-byte untuk memverifikasi integritas data (mendeteksi jika ciphertext diubah di database).

Password Admin: Di-hash menggunakan bcryptjs.

1.4 Skema Database (Prisma)
Tabel Report:

id (String, UUID, Primary Key)

ticketCode (String, Unique - contoh: ETH-2026-X8K2, disimpan plaintext atau di-hash untuk pencarian cepat)

category (String - contoh: Penyalahgunaan Akses, Konflik Kepentingan, Kebocoran Data)

encryptedIdentity (String, Nullable - berisi iv:authTag:ciphertext untuk Nama/Email jika pelapor mengisi)

encryptedTitle (String - iv:authTag:ciphertext)

encryptedDescription (String - iv:authTag:ciphertext)

encryptedEvidenceNote (String, Nullable - deskripsi/tautan bukti)

status (Enum/String: PENDING, INVESTIGATING, RESOLVED, REJECTED)

encryptedAdminNote (String, Nullable - balasan investigator untuk pelapor)

encryptionTimeMs (Float - mencatat waktu proses enkripsi dalam milidetik untuk data tabel pengujian jurnal)

createdAt (DateTime)

updatedAt (DateTime)

Tabel Admin:

id (String, UUID)

username (String, Unique)

passwordHash (String)

name (String)

1.5 Kebutuhan Non-Fungsional & Pengujian Jurnal
Keamanan: Tidak ada kunci enkripsi yang terekspos di sisi client (browser). Semua proses enkripsi dan dekripsi terjadi 100% di sisi server.

Metrik Pengujian (untuk bab Hasil & Pembahasan Jurnal):

Waktu eksekusi enkripsi dan dekripsi (ms).

Perbandingan ukuran teks plaintext vs ciphertext (dalam byte).

Uji integritas: Jika 1 karakter ciphertext diubah manual di SQLite, sistem harus gagal mendekripsi dan menampilkan peringatan keamanan (Tamper Detected).