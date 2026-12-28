# 15. Keputusan dan pertanyaan

Cara pakai:

- Keputusan baru: tambah baris `D-xx` beserta alasannya.
- Mengubah keputusan: jangan dihapus. Tulis "diganti oleh D-xx".
- Pertanyaan terjawab: tulis jawabannya dan tandai selesai.

## Keputusan yang sudah disepakati

| No | Keputusan | Alasan | Yang ditolak |
|---|---|---|---|
| D-01 | Aplikasi hanya menghitung, tidak menyimpan uang atau Pi | Tidak menanggung risiko uang orang, dan harga Pi sangat bergejolak | Menabung dalam Pi di aplikasi |
| D-02 | Target selalu dari rupiah. Pi hanya bonus | Rencana aman walau Pi jatuh ke nol | Target dalam Pi |
| D-03 | Member 30 hari dibayar dengan Pi | Memberi alasan membayar yang berulang | 1 Pi per perjalanan, 1 Pi per hari |
| D-04 | Mencatat gratis dan riwayat tidak pernah dikunci | Pencatatan adalah kebiasaan yang ingin dibentuk. Aplikasi lain mendapat ulasan buruk karena mengunci riwayat | Mencatat hanya untuk member |
| D-05 | Perjalanan bareng: 1 Pi untuk bergabung, kemajuan dalam persen | Pi dipakai di luar member, dan privasi terjaga | Menampilkan rupiah |
| D-06 | Data harga dari API dan data yang disusun sendiri | Tidak ada waktu mengumpulkan data dari pengguna Pi | Data dari Pioneer |
| D-07 | Fokus utama: target perjalanan, bukan pencatatan keuangan | Pencatatan akan berhadapan langsung dengan Pi Finance | Aplikasi keuangan lengkap |
| D-08 | KYC diurus sendiri dan tidak dianggap halangan | Keputusan 27 Desember 2026 | |
| D-21 | Nama aplikasi: Leewayfarer | Maknanya cocok dengan target yang mengikuti kurs dan ruang belanja harian. Tidak ditemukan produk dengan nama sama | Wayfarer dan Leeway (sudah dipakai aplikasi perjalanan dan anggaran), Air Finance, Roaster Fi, dan nama dengan kata "Pi" (dilarang pedoman merek Pi) |
| D-22 | Deploy di Vercel dulu, dengan alamat `*.vercel.app`. Domain sendiri dibeli mendekati batas submit | Keputusan 27 Desember 2026. Lihat [hosting.md](hosting.md) untuk syarat paketnya | Railway (D-10) |
| D-23 | Dikerjakan satu orang | Keputusan 27 Desember 2026 | |
| D-24 | Hapus akun tidak mengulang masa coba. Server menyimpan sidik (HMAC) dari `pi_uid` dan tanggal masa cobanya, tanpa data lain | Pi tidak memberikan status KYC ke aplikasi, jadi `uid` satu-satunya penanda. `uid` berubah kalau user mencabut izin, jadi pencegahannya tidak sempurna | Memeriksa lewat KYC (tidak tersedia) |
| D-25 | Repo GitHub publik sejak awal | Keputusan 27 Desember 2026 | Privat sampai submit |
| D-26 | Sepuluh bahasa dengan penutur terbanyak: Inggris, Mandarin, Hindi, Spanyol, Arab, Prancis, Bengali, Portugis, Indonesia, Urdu. Mata uang asal tetap rupiah | Keputusan 27 Desember 2026. Urutan dari Ethnologue 2026 lewat [Wikipedia](https://en.wikipedia.org/wiki/List_of_languages_by_total_number_of_speakers). Terjemahannya dibuat Claude dan belum diperiksa penutur asli | Hanya Indonesia dan Inggris |
| D-27 | Harga tiket tidak diisikan otomatis dan tidak ada di formulir utama. User boleh mengisinya di rincian | Keputusan 27 Desember 2026. Tidak ada sumber gratis yang izinnya jelas | Travelpayouts, angka perkiraan tanpa sumber |
| D-28 | Dua tab: Rencana dan Catatan. Perjalanan bareng dibuka dari kartu kecil di S-02 | Keputusan 28 Desember 2026. Bukan fitur utama, tetapi salah satu kegunaan Pi, jadi tidak ditonjolkan dan tidak disembunyikan | Tab Teman, tautan kecil saja |
| D-29 | Pengaturan dibuka dari ikon di kanan atas | Keputusan 28 Desember 2026. Mudah ditemukan di setiap layar | Tautan di bawah layar |
| D-30 | Berganti perjalanan dengan menggeser kartu di S-02 | Keputusan 28 Desember 2026 | Menekan nama kota, kembali ke S-01 |
| D-31 | Setelah membayar untuk bergabung, teman mengisi targetnya dulu, lalu ke layar grup | Keputusan 28 Desember 2026. Persennya langsung benar | Langsung ke layar grup |
| D-32 | Kabar kurs tampil di dua tempat: notifikasi HP dan pita di S-02. Simulasi dibuka dari baris kurs | Keputusan 28 Desember 2026. Notifikasi bisa tidak sampai | Notifikasi saja |
| D-33 | Kalau belanja hari ini lewat batas, layar menulis batas besok, bukan jumlah yang lewat | Keputusan 28 Desember 2026. Lebih menenangkan. Rumusnya di file 08 bagian 5, dibuat bersama T-50 | Menulis selisihnya, menampilkan Rp0 |

## Keputusan yang diusulkan di dokumen ini

Berlaku sampai dibantah. Semuanya ditulis saat menyusun dokumen, 27 Desember 2026.

| No | Keputusan | Alasan | Yang ditolak |
|---|---|---|---|
| **D-09** | **Catatan keuangan disimpan di server, dalam bentuk terenkripsi. Mengubah rencana awal yang ingin menyimpannya di HP** | Di iPhone, data di HP bisa hilang saat aplikasi ditutup (dokumentasi Pi dan WebKit). Ganti HP juga menghapus riwayat | Hanya di HP |
| D-10 | Semua di-deploy di Railway. **Diganti oleh D-22** | Aplikasi, database, dan tugas harian di satu tempat. Paket gratis Vercel hanya untuk pemakaian non-komersial | Vercel, VPS |
| D-11 | Satu proyek Next.js untuk tampilan dan API | Satu domain, satu deploy | Dua proyek |
| D-12 | Empat fitur dari Money Lover diambil: catatan cepat, catatan rutin, batas belanja, perkiraan mundur. Ringkasan mingguan kalau sempat | Keempatnya langsung mendukung tanggal berangkat | Fitur Money Lover lainnya |
| D-13 | User gratis memperbarui kurs dengan tombol, member otomatis | Semua orang merasakan inti produknya. Member membayar kemudahan | Kurs hanya untuk member |
| D-14 | Harga awal 10 Pi per 30 hari, coba gratis 7 hari | Sekitar Rp10.500. Tebakan, diuji 3 Januari | 20 Pi |
| D-15 | Dua bahasa (**bagian ini diganti oleh D-26**), tetapi mata uang asal hanya rupiah | Juri membaca Inggris, user pertama di Indonesia | Banyak mata uang asal |
| D-16 | Biaya kota disusun sendiri dan semua angkanya bisa diubah user | Tidak ada API gratis yang cocok | Numbeo, Amadeus |
| D-17 | Harga tiket diisi user, dengan angka awal dari data kita. **Diganti oleh D-27** | Data tiket gratis untuk rute Indonesia belum terbukti | Travelpayouts di versi pertama |
| D-18 | Pembuat perjalanan bareng tidak membayar, hanya teman yang bergabung | Yang mengajak tidak perlu dihalangi | Semua membayar |
| D-19 | Dua aplikasi Pi: Staging dan Production, dibuat di hari pertama | Tidak bisa diubah belakangan, dan dompet perlu waktu | Staging saja dulu |
| D-20 | Aplikasi Pi, bukan SoloHost | Perjalanan bareng butuh banyak user, sedangkan SoloHost hanya bisa dibuka pemiliknya | SoloHost |

## Pertanyaan terbuka

| No | Pertanyaan | Kenapa penting | Cara menjawab | Paling lambat |
|---|---|---|---|---|
| Q-01 | Nama aplikasi | Dipakai di domain, logo, dan konsol | **Selesai:** Leewayfarer, lihat D-21 | 27 Des |
| Q-02 | Apakah submit mensyaratkan aplikasi sudah **Listed**, KYC selesai, atau dompet disetujui? | Menentukan lanjut atau tidak | **Terjawab 27 Des** dari konsol: aplikasi Production sudah di-deploy, listing **sudah diajukan** (tidak perlu disetujui), dan tautan video tersimpan. Aturan listing Pi mewajibkan KYC selesai **sebelum** mengajukan listing. Dompet tidak disebut | 28 Des |
| Q-03 | Berapa lama persetujuan dompet Production? | Pembayaran asli untuk video | Ajukan dan tanyakan | 28 Des |
| Q-04 | Siapa yang KYC, dan apakah Fast Track cukup untuk developer? | Syarat listing | Coba, lalu lihat status di konsol | 28 Des |
| Q-05 | Apakah alamat PiNet keluar tepat setelah verifikasi domain? | Syarat submit | **Terjawab 27 Des:** iya, `pi_url` langsung keluar untuk Staging tanpa listing | 28 Des |
| Q-06 | Seberapa sering user iPhone harus login ulang? | Kenyamanan harian | T-12 | 28 Des |
| Q-07 | Apakah paket gratis CoinGecko boleh untuk aplikasi yang menerima bayaran? | Paket berbayarnya mencantumkan izin komersial, yang gratis tidak | Tanya dukungan CoinGecko. Kalau tidak boleh: user mengisi harga sendiri, atau cari sumber lain | 2 Jan |
| Q-08 | Apakah orang mau membayar 10 Pi? | Belum pernah diuji | Uji 3 Januari | 3 Jan |
| Q-09 | Siapa anggota tim dan berapa jam per hari? | Pembagian tugas | **Terjawab:** satu orang, lihat D-23. Jam per hari belum ditentukan | 28 Des |
| Q-10 | Dari mana angka biaya harian setiap kota? | Kepercayaan pada target | **Terjawab 27 Des:** statistik resmi tentang belanja turis asing, lihat file 08 bagian 10. Enam kota siap. Bangkok, Seoul, Kuala Lumpur, dan Istanbul ditunda karena izin datanya, lihat file 07 | 29 Des |
| Q-11 | Nilai `sandbox` untuk Staging yang sudah di-deploy? | Login bisa gagal | **Terjawab 27 Des:** `false`. Login berhasil di Pi Browser iPhone | 28 Des |
| Q-12 | Apakah tautan sumber ke CoinGecko melanggar aturan "jangan mengarahkan ke luar"? | Listing | Tanya di Discord Pi. Kemungkinan kecil dipermasalahkan | 3 Jan |
| Q-13 | Berapa anggaran per bulan setelah lomba? | Railway berbayar | Diputuskan tim, lihat [hosting.md](hosting.md) | 10 Jan |
| Q-14 | Domain Production yang dibeli? | Dibutuhkan T-14, dan sulit diganti setelah terdaftar di Pi | `leewayfarer.com`, `.app`, dan `.finance` kosong saat dicek 27 Desember 2026. **Sementara:** `leewayfarer.vercel.app` (D-22). Kriteria penilaian tidak menyebut domain. Kalau membeli, paling lambat sebelum listing diajukan, karena ganti domain berarti verifikasi ulang | 3 Jan |
| Q-16 | Kalau user menghapus akun lalu mendaftar lagi, apakah ia mendapat masa coba baru? FR-MEM-01 menulis "sekali per akun", tetapi hapus akun membuang semua jejaknya | Masa coba bisa diulang terus | **Terjawab:** tidak boleh, lihat D-24 | 30 Des |
| Q-17 | Apakah harga tiket bisa diambil dari API gratis? | Target tanpa tiket terlalu rendah | **Ditutup 27 Des:** tidak dipakai dulu, lihat D-27. Catatan kalau dibuka lagi: kandidat: Travelpayouts (Aviasales Data API). Gratis, perlu akun dan token, dan harganya dari pencarian orang lain beberapa hari terakhir, bukan harga langsung. Amadeus Self-Service ditutup Juli 2026, Kiwi hanya untuk undangan. **Yang belum jelas:** syarat partnernya, terutama apakah harga boleh tampil tanpa tautan Aviasales dan boleh disimpan. User perlu membuka syaratnya dan membuat akun | – |
| Q-15 | Apakah nama Leewayfarer bebas dari merek dagang orang lain? | Belum pernah dicek | Cari di pangkalan data merek DJKI dan USPTO | 4 Jan |
