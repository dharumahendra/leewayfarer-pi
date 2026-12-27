# 03. Spesifikasi kebutuhan (SRS)

File ini merangkum apa yang dibangun dan batasannya. Rinciannya ada di [04](04-functional-requirements.md) (fungsional) dan [05](05-non-functional-requirements.md) (non-fungsional).

## 1. Ruang lingkup

Leewayfarer adalah aplikasi web di dalam Pi Browser. Fungsinya menghitung dan memperbarui rencana tabungan ke luar negeri.

**Termasuk:** perhitungan target dari kurs, catatan setoran, catatan pemasukan dan pengeluaran, bonus dari Pi, member 30 hari, perjalanan bareng, dan notifikasi.

**Tidak termasuk:** semua yang ada di bagian "Tidak akan dibuat" pada [01-product.md](01-product.md).

## 2. Istilah

| Istilah | Arti |
|---|---|
| Pi Browser | Aplikasi HP tempat aplikasi Pi dibuka |
| PiNet | Alamat `*.pinet.com` yang membuat aplikasi Pi bisa dibuka juga dari browser biasa |
| Staging | Versi uji dengan Test Pi yang tidak bernilai. Nama lamanya Testnet |
| Production | Versi asli dengan Pi sungguhan. Nama lamanya Mainnet |
| Sandbox | Halaman di komputer untuk mencoba aplikasi dari laptop developer |
| U2A | Pembayaran dari user ke aplikasi |
| A2U | Pembayaran dari aplikasi ke user. Tidak tersedia untuk aplikasi Production biasa |
| KYC | Pemeriksaan identitas |
| Setoran | Catatan bahwa user sudah menyisihkan uang di rekeningnya sendiri |
| Target | Total rupiah yang dibutuhkan untuk satu perjalanan |

## 3. Gambaran sistem

```text
Pi Browser / browser biasa
        │
        ▼
  Aplikasi web + API  ──────►  Pi Platform (login, pembayaran, notifikasi)
        │
        ▼
     Postgres  ◄──────  Tugas harian  ──────►  Frankfurter (kurs), CoinGecko (harga Pi)
```

## 4. Kelompok pengguna

| Kelompok | Hak |
|---|---|
| Pengunjung | Menghitung target, bonus Pi, dan melihat pratinjau undangan |
| User | Semua milik pengunjung, ditambah menyimpan satu perjalanan dan mencatat tanpa batas |
| Member | Semua milik user, ditambah rencana otomatis dan perjalanan tanpa batas |

Tidak ada halaman admin di versi pertama. Pemeriksaan data dilakukan lewat database ([runbook.md](runbook.md)).

## 5. Batasan dari luar

| No | Batasan | Sumber | Akibatnya |
|---|---|---|---|
| C-01 | Login hanya boleh dengan Pi | Aturan listing Pi | Tidak ada login email atau Google |
| C-02 | Semua transaksi hanya dalam Pi | Aturan listing Pi | Rupiah hanya ditampilkan sebagai angka hitungan |
| C-03 | Aplikasi tidak bisa membayar user di Production | Dokumentasi A2U | Tidak ada hadiah, dan **tidak ada pengembalian pembayaran** |
| C-04 | Langganan otomatis baru ada di Staging | Dokumentasi langganan | Member diperpanjang manual setiap 30 hari |
| C-05 | Dompet aplikasi di Production perlu disetujui tim Pi | Panduan Launch | Ajukan secepatnya, sediakan rencana cadangan |
| C-06 | Aplikasi Staging tidak bisa diubah menjadi Production | Panduan agen Pi | Dua aplikasi dengan dua domain berbeda |
| C-07 | Nama dan domain tidak boleh diawali "pi", logo dan warna Pi tidak boleh dipakai sebagai identitas kita | Pedoman merek Pi | Nama, logo, dan warna sendiri |
| C-08 | Hindari mengirim user ke situs lain | Aturan listing Pi | Tidak ada tautan pemesanan |
| C-09 | Kumpulkan data seperlunya | Aturan listing Pi | Tidak meminta email atau nomor HP |
| C-10 | Aplikasi dimuat di dalam bingkai. Di iPhone, cookie dan penyimpanan lokal di dalamnya tidak bisa diandalkan | Dokumentasi Pi dan WebKit | Data disimpan di server, dan sesi tidak memakai cookie |
| C-11 | Batas submit 6 Januari 2027, 14:59 WIB | Halaman hackathon | Lihat [12-plan.md](12-plan.md) |

## 6. Asumsi

Asumsi berlaku sampai dibantah. Kalau salah satu keliru, periksa file yang disebut.

| No | Asumsi | Kalau keliru |
|---|---|---|
| A-01 | User pertama kita di Indonesia, jadi mata uang asal cukup rupiah | Tambah mata uang asal. Database sudah menyediakan kolomnya |
| A-02 | User jujur mencatat setorannya | Persentase di grup kehilangan arti. Tidak ada cara memeriksanya tanpa sambungan bank |
| A-03 | 10 Pi per 30 hari tidak terasa mahal | Ubah harga di pengaturan server, tanpa ubah kode |
| A-04 | Sepuluh kota cukup untuk versi pertama | User tetap bisa memilih "Kota lain" dan mengisi angkanya sendiri |
| A-05 | Semua user memakai waktu Jakarta | Tambah zona waktu per user |

## 7. Data

Data yang disimpan di server, cara melindunginya, dan masa simpannya ada di [05](05-non-functional-requirements.md) bagian Privasi. Bentuk tabelnya ada di [07-interfaces.md](07-interfaces.md).

## 8. Peta kebutuhan

| Use case | Kebutuhan | Layar | Tugas |
|---|---|---|---|
| UC-01 | FR-PLN-01 s.d. 06 | S-01 | T-20 s.d. T-24 |
| UC-02 | FR-ACC-01 s.d. 03, FR-MEM-01 | S-01, S-02 | T-30, T-31 |
| UC-03 | FR-SAV-01 s.d. 03 | S-02 | T-32 |
| UC-04 | FR-LOG-01 s.d. 05 | S-03 | T-33, T-34 |
| UC-05 | FR-PIB-01 s.d. 04 | S-01, S-02 | T-25 |
| UC-06 | FR-MEM-02, 09, FR-PAY-01 s.d. 06 | S-04 | T-40 s.d. T-43 |
| UC-07 | FR-MEM-03, 06, 07 | S-02 | T-50, T-51 |
| UC-08 | FR-MEM-04, FR-NTF-01 s.d. 03, FR-JOB-01 s.d. 04 | S-06 | T-52, T-53 |
| UC-09 | FR-MEM-05 | S-05 | T-54 |
| UC-10 | FR-GRP-01, 02 | S-07 | T-60 |
| UC-11 | FR-GRP-03 s.d. 05, 07 | S-07, S-08 | T-61, T-62 |
| UC-12 | FR-GRP-06 | S-07 | T-63 |
| UC-13 | FR-ACC-04 | S-06 | T-35 |

Kebutuhan yang tidak terikat ke satu use case:

| Kebutuhan | Layar | Tugas |
|---|---|---|
| FR-ACC-05 Pilihan bahasa | Semua | T-23, T-72 |
| FR-PLN-07 Kota lain | S-01 | T-55 |
| FR-MEM-08 Lebih dari satu perjalanan | S-02 | T-54 |
| FR-MEM-10 Ringkasan mingguan | | Belum dijadwalkan, hanya kalau sempat |

## 9. Syarat produk diterima

Versi untuk submit dianggap selesai kalau semua ini benar:

1. Semua kebutuhan berlabel **Wajib** di file 04 lulus syaratnya.
2. Layar pertama terbuka dari Chrome biasa tanpa login.
3. Satu pembayaran selesai dari ujung ke ujung, minimal dengan Test Pi.
4. Contoh hitungan di file 08 lulus sebagai tes otomatis.
5. Tidak ada kunci rahasia di repo.
