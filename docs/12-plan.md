# 12. Rencana kerja

Batas submit **Rabu, 6 Januari 2027, 14:59 WIB**. Target kita **Selasa malam, 5 Januari**. Hari Rabu hanya cadangan.

Tiga aturan:

1. **Yang paling berisiko dulu.** Hari pertama membuktikan login, bayar, dan PiNet dengan aplikasi yang nyaris kosong.
2. **Inti selesai 1 Januari.** Fitur dibekukan 2 Januari malam.
3. **Tiga hari terakhir untuk orang, video, dan dokumen submit.**

Pemilik tugas ditulis di [13-team-workflow.md](13-team-workflow.md). Kemajuan dicentang di [PROGRESS.md](PROGRESS.md).

## Hari 0: Minggu, 27 Desember. Persiapan

| No | Tugas | Selesai kalau |
|---|---|---|
| T-01 | Pilih nama dan ganti penanda di semua dokumen | **Selesai 27 Desember:** Leewayfarer |
| T-02 | Semua anggota membuat akun Pi, verifikasi email, dan daftar hackathon | Semua nama terdaftar di konsol |
| T-03 | Mulai KYC untuk calon pemilik aplikasi | Pengajuan terkirim |
| T-04 | Siapkan repo GitHub, akun Railway, dan domain | Tiga-tiganya bisa diakses |
| T-05 | Pindahkan folder ini menjadi repo sendiri | Dokumen ada di repo baru |

## Hari 1: Senin, 28 Desember. Buktikan yang berisiko

| No | Tugas | Selesai kalau |
|---|---|---|
| T-10 | Rangka Next.js, sambungkan MCP Pi, daftarkan aplikasi Staging, login di Sandbox | Nama pengguna muncul dari `GET /v2/me` |
| T-11 | Deploy Staging ke Railway, verifikasi domain | `pi_url` terbuka di Pi Browser **dan** Chrome biasa tanpa login |
| T-12 | Uji di satu Android dan satu iPhone | Tercatat: apakah sesi dan penyimpanan bertahan setelah aplikasi ditutup |
| T-13 | Satu pembayaran Test Pi paling sederhana | `complete` menjawab 200 |
| T-14 | Buat aplikasi Production dengan domain sendiri, lalu ajukan dompetnya | Pengajuan terkirim |
| T-15 | Buka form submit di konsol dan catat semua isiannya | File 14 diperbarui, Q-02 terjawab |

## Hari 2: Selasa, 29 Desember. Layar pertama

**Pagi: putuskan lanjut atau berhenti.** Lanjut kalau T-10, T-11, dan T-13 berhasil, dan T-15 menunjukkan kita memenuhi syarat submit.

| No | Tugas | Kebutuhan | Selesai kalau |
|---|---|---|---|
| T-20 | Modul hitungan dan tesnya | FR-PLN-02, 06 | Semua contoh di file 08 lulus |
| T-21 | Data 10 kota dengan sumber | FR-PLN-01, 03 | Setiap kota punya tautan sumber dan tanggal. Yang tidak ada sumbernya dibuang |
| T-22 | Ambil kurs dan harga Pi, simpan di database | FR-JOB-01, 02 | Tetap jalan saat sumbernya mati |
| T-23 | Layar S-01, sekarang dalam 10 bahasa (D-26) | FR-PLN-01, FR-ACC-05 | Angka berubah saat diketik |
| T-24 | Rincian biaya dan tombol perbarui kurs | FR-PLN-03, 04, 05 | |
| T-25 | Bonus Pi | FR-PIB-01 s.d. 04 | |

## Hari 3: Rabu, 30 Desember. Akun dan catatan

| No | Tugas | Kebutuhan |
|---|---|---|
| T-30 | Login menjadi akun, sesi, batas permintaan | FR-ACC-01, 02 |
| T-31 | Simpan perjalanan, bawa isian sebelum login, mulai masa coba | FR-ACC-03, FR-MEM-01 |
| T-32 | Setoran dan layar S-02 | FR-SAV-01 s.d. 03 |
| T-33 | Catatan cepat | FR-LOG-01, 02 |
| T-34 | Catatan rutin dan daftar bulanan | FR-LOG-03 s.d. 05 |
| T-35 | Hapus akun | FR-ACC-04 |
| T-36 | Ubah dan hapus perjalanan | FR-PLN-08 |

## Hari 4: Kamis, 31 Desember. Pembayaran

| No | Tugas | Kebutuhan |
|---|---|---|
| T-40 | Pesanan dan harga dari server | FR-PAY-01 |
| T-41 | Setujui dan selesaikan, aman diulang | FR-PAY-02, 03, 05 |
| T-42 | Pembayaran tertunda dan dibatalkan | FR-PAY-04 |
| T-43 | Layar member dan riwayat | FR-MEM-02, 09, FR-PAY-06 |

Selesai kalau sepuluh tes pembayaran di file 11 lulus.

## Hari 5: Jumat, 1 Januari. Rencana otomatis

| No | Tugas | Kebutuhan |
|---|---|---|
| T-50 | Batas belanja hari ini | FR-MEM-06 |
| T-51 | Perkiraan maju atau mundur | FR-MEM-07 |
| T-52 | Tugas harian dengan Vercel Cron | FR-JOB-01 s.d. 04, FR-MEM-03 |

**Titik periksa: inti selesai.** Alur ini harus berjalan di HP sungguhan: hitung target, simpan, catat, bayar Test Pi, lihat batas belanja, dan besoknya kurs berubah sendiri.

## Hari 6: Sabtu, 2 Januari. Bareng teman

| No | Tugas | Kebutuhan |
|---|---|---|
| T-60 | Buat grup dan bagikan undangan | FR-GRP-01, 02 |
| T-61 | Pratinjau dan bergabung dengan 1 Pi | FR-GRP-03, 04 |
| T-62 | Layar kemajuan dan keluar grup | FR-GRP-05, 07 |
| T-53 | Notifikasi: kabar kurs dan pengingat | FR-MEM-04, FR-NTF-01 s.d. 03 |
| T-54 | Simulasi kurs dan perjalanan kedua | FR-MEM-05, 08 |
| T-55 | Kota lain yang diisi sendiri | FR-PLN-07 |
| T-63 | Ingatkan teman (kalau sempat) | FR-GRP-06 |

**Malam: fitur dibekukan.** Yang belum selesai dibuang, bukan ditunda.

## Hari 7: Minggu, 3 Januari. Orang lain mencoba

| No | Tugas | Selesai kalau |
|---|---|---|
| T-70 | 3 sampai 5 orang mencoba | Empat pertanyaan di file 11 terjawab |
| T-71 | Perbaiki yang membuat orang bingung | Tidak ada temuan besar yang tersisa |
| T-72 | Periksa semua teks bahasa Inggris, dan minta penutur asli memeriksa bahasa lain | |
| T-73 | Kebijakan privasi sesuai kenyataan | Halaman `/privacy` terbuka tanpa login |
| T-74 | Logo dan warna | 1024 × 1024, lolos pedoman merek Pi |
| T-75 | Daftar periksa listing dan keamanan | Semua tercentang |

## Hari 8: Senin, 4 Januari. Production dan video

| No | Tugas | Selesai kalau |
|---|---|---|
| T-80 | Deploy Production, uji di dua HP | Kalau dompet sudah disetujui, satu pembayaran asli selesai |
| T-81 | Rekam dan sunting video, maksimal 3 menit | Terbuka untuk umum |
| T-82 | Tangkapan layar dan teks bahasa Inggris | Sesuai file 14 |
| T-83 | Isi halaman listing dan ajukan peninjauan | Status pengajuan terlihat di konsol |

## Hari 9: Selasa, 5 Januari. Submit

| No | Tugas | Selesai kalau |
|---|---|---|
| T-84 | Satu anggota mengirim, satu anggota memeriksa | Bukti terkirim disimpan |

## Kalau terlambat, buang dengan urutan ini

1. Ringkasan mingguan (sudah di luar jadwal)
2. T-63 Ingatkan teman
3. T-55 Kota lain
4. T-54 Simulasi kurs dan perjalanan kedua
5. T-53 Notifikasi
6. T-60 s.d. T-62 Perjalanan bareng

**Yang tidak boleh dibuang:** layar pertama tanpa login, login, setoran, catatan cepat, bonus Pi, pembayaran member, batas belanja, dan kurs harian.

## Risiko

| Risiko | Kemungkinan | Dampak | Yang dilakukan |
|---|---|---|---|
| Dompet Production tidak disetujui tepat waktu | Tinggi | Pembayaran asli tidak bisa ditunjukkan | Ajukan 28 Desember. Rencana cadangan di file 14 |
| KYC belum selesai | Sedang | **Listing tidak bisa diajukan, jadi tidak bisa submit** | Selesaikan sebelum 4 Januari (Q-02) |
| Data kota tidak lengkap | Sedang | Daftar kota sedikit | Lima kota yang benar lebih baik daripada sepuluh yang ditebak |
| Pi Browser berperilaku lain di iPhone | Sedang | Sebagian user terganggu | Diuji hari pertama |
| Tenggat lain berdekatan | Tinggi | Tenaga terbagi | Putuskan 29 Desember |
