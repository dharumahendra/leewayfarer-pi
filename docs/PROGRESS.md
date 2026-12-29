# Kemajuan

Satu tempat untuk melihat posisi proyek. Diperbarui setiap hari kerja.

Terakhir diperbarui: 28 Desember 2026

Tanda: `[ ]` belum, `[~]` sedang, `[x]` selesai, `[-]` dibuang.

## Titik periksa

| Tanggal | Yang harus sudah ada | Status |
|---|---|---|
| Sen 28 Des | Login, bayar Test Pi, dan PiNet terbukti jalan | selesai 27 Des di iPhone, Android belum |
| Sel 29 Des, pagi | Keputusan lanjut atau berhenti | belum |
| Jum 1 Jan | Inti selesai di HP sungguhan | belum |
| Sab 2 Jan, malam | Fitur dibekukan | belum |
| Min 3 Jan | 3 sampai 5 orang sudah mencoba | belum |
| Sel 5 Jan, malam | Terkirim | belum |

## Tugas

**Hari 0**
- [x] T-01 Nama
- [ ] T-02 Akun Pi dan pendaftaran hackathon
- [ ] T-03 KYC
- [~] T-04 Repo, Vercel, domain
- [x] T-05 Pindahkan folder

**Hari 1**
- [x] T-10 Rangka dan login (dibuktikan di Pi Browser, bukan Sandbox)
- [~] T-11 Deploy Staging dan PiNet
- [~] T-12 Uji Android dan iPhone
- [x] T-13 Pembayaran Test Pi pertama
- [~] T-14 Aplikasi Production dan pengajuan dompet
- [x] T-15 Baca form submit

**Hari 2**
- [x] T-20 Modul hitungan
- [x] T-21 Data kota (6 dari 10, sisanya ditunda karena izin data)
- [x] T-22 Kurs dan harga Pi
- [~] T-23 Layar pertama (ada di Staging, belum dilihat di HP)
- [~] T-24 Rincian biaya (ada di Staging, belum dilihat di HP)
- [~] T-25 Bonus Pi (ada di Staging, belum dilihat di HP)

**Hari 3**
- [~] T-30 Akun dan sesi (ada di Staging, belum dicoba di HP)
- [~] T-31 Simpan perjalanan (ada di Staging, belum dicoba di HP)
- [~] T-32 Setoran (ada di Staging, belum dicoba di HP)
- [~] T-33 Catatan cepat (ada di Staging, belum dicoba di HP)
- [~] T-34 Catatan rutin dan total bulanan (ada di Staging, belum dicoba di HP)
- [~] T-35 Hapus akun (ada di Staging, belum dicoba di HP)
- [~] T-36 Ubah dan hapus perjalanan (ada di Staging, belum dicoba di HP)

**Hari 4**
- [~] T-40 Pesanan (ada di Staging, belum dicoba di HP)
- [~] T-41 Setujui dan selesaikan (ada di Staging, belum dicoba dengan Test Pi sungguhan)
- [~] T-42 Pembayaran tertunda (ada di Staging, belum dicoba dengan Test Pi sungguhan)
- [~] T-43 Layar member (ada di Staging, belum dicoba dengan Test Pi sungguhan)

**Hari 5**
- [~] T-50 Batas belanja (ada di Staging, belum dicoba di HP)
- [~] T-51 Perkiraan mundur (ada di Staging, belum dicoba di HP)
- [~] T-52 Tugas harian dengan Vercel Cron (selesai di laptop, belum di Staging)

**Hari 6**
- [ ] T-53 Notifikasi
- [ ] T-54 Simulasi dan perjalanan kedua
- [ ] T-55 Kota lain
- [ ] T-60 Buat grup
- [ ] T-61 Bergabung
- [ ] T-62 Kemajuan grup
- [ ] T-63 Ingatkan teman

**Hari 7**
- [ ] T-70 Orang lain mencoba
- [ ] T-71 Perbaikan
- [ ] T-72 Bahasa Inggris
- [ ] T-73 Kebijakan privasi
- [ ] T-74 Logo dan warna
- [ ] T-75 Daftar periksa

**Hari 8 dan 9**
- [ ] T-80 Production
- [ ] T-81 Video
- [ ] T-82 Gambar dan teks
- [ ] T-83 Listing
- [ ] T-84 Submit

## Penghambat

| Tanggal | Penghambat | Tugas | Siapa | Status |
|---|---|---|---|---|
| 27 Des | Nama belum dipilih | T-01 | | selesai: Leewayfarer |
| 27 Des | KYC harus selesai sebelum listing diajukan, dan listing adalah syarat submit | T-03 | | terbuka |
| 27 Des | Pi menolak pendaftaran aplikasi Staging: email akun Pi belum terverifikasi | T-02, T-10 | | selesai: memakai akun Pi baru |
| 27 Des | Ada dua akun Pi milik satu orang. Pi hanya membolehkan satu, dan bisa jadi masalah saat KYC | T-02, T-03 | | terbuka |

## Hasil pembuktian

Diisi dari T-10 sampai T-15: apa yang dites, di HP apa, dan hasilnya.

| Tanggal | Yang dites | Di mana | Hasil |
|---|---|---|---|
| 27 Des | Token palsu dikirim ke `POST /api/auth/pi` | Server production di laptop, Pi Platform asli | Ditolak dengan 401 |
| 27 Des | Header `/` | Server production di laptop | `frame-ancestors` sesuai file 09, tanpa `X-Frame-Options` |
| 27 Des | Layar pertama tanpa login, header, dan penolakan token palsu | https://leewayfarer-staging.vercel.app | Lulus |
| 27 Des | Verifikasi domain Staging lewat `/validation-key.txt` | Konsol Pi (MCP) | Lulus. `pi_url` langsung keluar tanpa listing: https://leewayfarerstagi2234.pinet.com |
| 27 Des | Login Pi sungguhan di Staging | iPhone, Pi Browser | Lulus, dilaporkan user. Memakai `sandbox: false` |
| 27 Des | Pembayaran 1 Test Pi lewat `/test-payment` | iPhone, Pi Browser | Lulus. Layar menampilkan selesai (dilaporkan user), 1 Test Pi masuk ke dompet aplikasi di blockchain Testnet pukul 22.26 WIB, dan konsol Pi mencatat `process_transaction` |
| 27 Des | Kurs lima mata uang kota, harga Pi, dan `/api/health` dengan database Neon | https://leewayfarer-staging.vercel.app | Lulus. Mata uang yang tidak dikenal ditolak dengan 400 |

## Catatan harian

- **27 Des:** dokumen selesai ditulis dan nama dipilih: Leewayfarer.
- **27 Des, malam:** dokumen dipindah ke `docs/` dan `CLAUDE.md` ke akar proyek. Repo Git lokal dibuat, belum ada commit dan belum ada di GitHub. T-20 selesai: semua contoh di file 08 menjadi tes. T-10 sebagian: rangka Next.js, header bingkai, `/validation-key.txt`, dan pemeriksaan token ke `GET /v2/me` sudah jalan di laptop. Yang tersisa: daftar aplikasi Staging, lalu login sungguhan di Sandbox.
- **27 Des, malam:** repo publik dibuat di GitHub. Keputusan D-22 sampai D-25 dicatat: Vercel dulu, dikerjakan sendiri, masa coba tidak bisa diulang, repo publik. Syarat submit sudah dibaca (T-15).
- **27 Des, malam:** Staging hidup di https://leewayfarer-staging.vercel.app. Server MCP Pi sudah tersambung dan login, tetapi alatnya baru muncul setelah Claude Code dibuka ulang. **Langkah berikutnya:** daftarkan aplikasi `Leewayfarer (Staging)` di Testnet dengan `development_url` `http://localhost:3000`, uji login di Sandbox, lalu isi `frontend_url` dan verifikasi domain.
- **27 Des, malam:** aplikasi `Leewayfarer (Staging)` terdaftar di Testnet (ID di `.pi-onboard.json`), `PI_VALIDATION_KEY` dipasang di Vercel, dan domain terverifikasi. **Langkah berikutnya:** coba login di Pi Browser lewat `pi_url`, lalu buat dompet aplikasi Staging untuk T-13.
- **27 Des, malam:** login di iPhone berhasil. Halaman uji `/test-payment` dan rutenya siap untuk T-13, hanya di Staging. **Menunggu user:** dompet aplikasi Staging, lalu `PI_NETWORK_API_KEY` di Vercel dan deploy ulang.
- **27 Des, malam:** T-13 selesai, pembayaran Test Pi pertama berhasil. Aplikasi Production `Leewayfarer` terdaftar di Mainnet dan tersambung ke Staging. **Menunggu user:** pengajuan dompet Production (T-14) dan KYC (T-03). **Langkah berikutnya untuk kode:** T-21 sampai T-23.
- **27 Des, malam:** T-21 selesai untuk enam kota: Tokyo, Osaka, Singapura, Hong Kong, Taipei, Sydney. Angkanya dari statistik resmi belanja turis (file 08 bagian 10). Bangkok, Seoul, Kuala Lumpur, dan Istanbul ditunda karena izin datanya. Perkiraan harga tiket masih kosong untuk semua kota. **Langkah berikutnya untuk kode:** T-22, butuh database Neon dari user.
- **27 Des, malam:** kode T-22 selesai: tabel `fx_rates` dan `pi_prices`, `GET /api/rates/:currency`, `GET /api/pi-price`, dan `/api/health` dengan umur kurs. Sumber yang mati sudah dites dengan tiruan: angka terakhir tetap dipakai. Database Staging dibuat di Neon (Singapura, paket gratis) dan sudah tersambung ke Staging. **Langkah berikutnya untuk kode:** T-23.
- **27 Des, malam:** T-23 selesai di laptop: layar pertama dalam dua bahasa, target berubah saat diketik, dan garis haluan menunjukkan lebih cepat atau lebih lambat. Dites di Chrome selebar 360 piksel, termasuk saat kurs gagal diambil. Harga tiket dibiarkan kosong karena belum ada sumbernya. **Menunggu:** deploy Staging, lalu dilihat di iPhone. **Langkah berikutnya untuk kode:** T-24, termasuk sumber angka biaya kota yang wajib tampil.
- **27 Des, malam:** T-24 selesai di laptop: rincian target, semua angka bisa diubah, sumber dan lisensi data kota tampil, dan tombol perbarui kurs. Aplikasi sekarang punya 10 bahasa (D-26). Harga tiket dari API gratis menjadi Q-17. **Menunggu:** deploy Staging, lalu dilihat di iPhone. **Langkah berikutnya untuk kode:** T-25.
- **27 Des, malam:** T-23 dan T-24 sudah di Staging. T-25 selesai di laptop: bonus Pi dengan jam harga, sumber, dan peringatan, dan tidak menyentuh target. Contoh A di file 08 cocok di layar. Kolom harga tiket keluar dari formulir utama (D-27). **Menunggu:** deploy T-25 dan pengecekan di iPhone. **Langkah berikutnya untuk kode:** T-30, butuh `SESSION_SECRET`.
- **27 Des, malam:** T-25 sudah di Staging. T-30 selesai di laptop: login membuat akun, sesi bertanda tangan berlaku 24 jam, `GET /api/me`, dan batas 60 percobaan login per alamat dalam 10 menit. `SESSION_SECRET` sudah ada di laptop dan Vercel Staging, dengan nilai berbeda. **Menunggu:** migrasi `0001_accounts` di database Staging **sebelum** deploy, lalu login di iPhone. **Langkah berikutnya untuk kode:** T-31.
- **27 Des, malam:** T-30 sudah di Staging. T-31 selesai di laptop: tombol `Simpan perjalanan ini` memicu login lalu menyimpan isian di layar, jumlah uang dienkripsi, dan masa coba 7 hari dimulai sekali per akun Pi. Dicoba di Chrome dengan login Pi tiruan dan database sementara. **Menunggu:** `DATA_ENCRYPTION_KEY` di Vercel Staging (nilai yang sama dengan laptop) dan migrasi `0002_trips`, keduanya **sebelum** deploy, lalu dicoba di iPhone. **Langkah berikutnya untuk kode:** T-32.
- **28 Des, dini hari:** T-31 sudah di Staging, dengan `DATA_ENCRYPTION_KEY` yang sama dengan laptop. T-32 selesai di laptop: `/trip/:id` dengan angka hari ini, setoran yang bisa ditambah, diubah, dan dihapus, bonus Pi, dan tombol perbarui kurs. User lama masuk lewat `Buka perjalananku`. **Menunggu:** migrasi `0003_savings` di database Staging **sebelum** deploy, lalu dicoba di iPhone. **Belum ada di rencana:** mengubah dan menghapus perjalanan yang sudah tersimpan. **Langkah berikutnya untuk kode:** T-33.
- **28 Des:** T-32 sudah di Staging. T-33 dan T-36 selesai di laptop: `/entries` membaca `kopi 20rb, makan 35rb`, bisa dibatalkan, diubah, dan dihapus, dan bagian yang tidak terbaca tetap di kolom isian. Perjalanan bisa diubah dan dihapus, dan setorannya tetap ada setelah diubah. Jumlah dan keterangan catatan dienkripsi. Angka dari papan ketik Arab, Urdu, Hindi, Bengali, dan Mandarin ikut terbaca, tetapi tebakan kategori baru mengenal kata Indonesia dan Inggris. **Menunggu:** migrasi `0004_entries` di database Staging **sebelum** deploy, lalu dicoba di iPhone. **Langkah berikutnya untuk kode:** T-34.
- **28 Des, siang:** T-33 dan T-36 sudah di Staging, dengan kategori otomatis dalam 10 bahasa. T-34 selesai di laptop: catatan rutin diisi sekali, total masuk dan keluar per bulan, dan bulan lama selalu bisa dibuka. Mengubah catatan rutin tidak mengubah total bulan sebelumnya. Kurs yang gagal diambil saat belum ada kurs tersimpan sekarang dicoba lagi setelah 5 detik, bukan 60. **Menunggu:** migrasi `0005_recurring` di database Staging **sebelum** deploy, lalu dicoba di iPhone. **Langkah berikutnya untuk kode:** T-35.
- **28 Des, siang:** T-34 sudah di Staging. T-35 selesai di laptop: layar `/settings` dengan **Hapus akunku**, yang meminta user mengetik kata HAPUS dalam bahasanya. Tes memeriksa semua tabel setelah penghapusan, jadi tabel baru ikut terperiksa. Yang tersisa hanya penanda masa coba (D-24). Tidak ada migrasi untuk T-35. **Untuk T-40:** `orders` dan `payments` harus mengosongkan `user_id`, bukan ikut terhapus. **Untuk T-73:** kebijakan privasi menulis cadangan 6 hari (Railway), padahal database Staging ada di Neon. **Langkah berikutnya untuk kode:** T-40.
- **28 Des, sore:** T-35 sudah di Staging. T-40 dan T-41 selesai di laptop: harga dari server, member 30 hari hanya setelah `complete` dari Pi, dan aman dipanggil berulang. Satu pesanan hanya bisa dibayar satu pembayaran. Tes 1 sampai 6 di file 11 sudah ada, dengan Pi tiruan. **Belum terbukti:** pembayaran Test Pi sungguhan lewat rute ini, karena layar bayarnya baru dibuat di T-43. **Menunggu:** migrasi `0006_orders` di database Staging **sebelum** deploy. **Untuk T-42:** pembayaran yang sudah selesai di Pi tetapi belum tercatat di kita tidak dikirim ulang lewat `onIncompletePayment`, jadi harus diperiksa sendiri saat login. Akun yang dihapus di tengah pembayaran juga perlu ditangani. **Langkah berikutnya untuk kode:** T-42, lalu T-43.
- **28 Des, malam:** T-40 dan T-41 sudah di Staging, bersama pemeriksaan pembayaran yang terlewat di setiap login. T-42 dan T-43 selesai di laptop: `/member` dengan harga, tanggal habis, dan riwayat; pembayaran yang dibatalkan, macet, atau putus di tengah dibereskan sendiri; dan setelah masa member habis hanya perjalanan tertua yang bisa diubah. Halaman uji `/test-payment` sudah dihapus. Seluruh alur dicek di browser dengan Pi tiruan, dalam 10 bahasa. **Belum terbukti:** pembayaran Test Pi sungguhan di iPhone lewat layar ini. Tidak ada migrasi untuk T-42 dan T-43. **Untuk T-50 sampai T-54:** tambahkan satu baris isi member di `/member` setiap fiturnya bisa dipakai. **Langkah berikutnya untuk kode:** T-50.
- **28 Des, malam:** T-42 dan T-43 sudah di Staging. T-50 dan T-51 selesai di laptop: S-02 menampilkan batas belanja hari ini, batas besok kalau hari ini sudah terpakai (D-33), dan perkiraan untuk perjalanan terdekat. Angkanya ikut di `GET /api/trips/:id`, jadi rute `/today` tidak dibuat. Tidak ada migrasi. **Yang menghalangi tes Test Pi:** `PAYMENTS_ENABLED` di Vercel Staging belum `true`, jadi tombol bayar tidak muncul. **Langkah berikutnya untuk kode:** T-52.
- **29 Des:** T-50 dan T-51 sudah di Staging, dan `PAYMENTS_ENABLED` di sana sekarang `true`, jadi Test Pi sudah bisa dicoba di iPhone. T-52 selesai di laptop: `/api/cron/daily` mengambil kurs dan harga Pi, lalu mengganti kurs perjalanan member. Dicoba di server lokal dengan sumber asli, dan 1.000 user selesai dalam 3 detik. **Sebelum deploy T-52:** jalankan migrasi `0007_daily`, lalu pasang `CRON_SECRET` di Vercel Staging. **Setelah deploy:** pastikan ada baris `done` di `job_runs` setelah pukul 21.00 WIB. **Langkah berikutnya untuk kode:** T-60.
