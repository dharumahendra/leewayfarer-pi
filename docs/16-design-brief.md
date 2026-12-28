# 16. Bahan desain UI/UX untuk Pencil

File ini berisi semua yang perlu digambar: halaman, fitur di setiap halaman, keadaannya, notifikasi, teks, dan angka contoh. Cukup file ini yang diberikan ke Pencil, bersama gambar referensi.

Dirangkum dari file 01 sampai 15 dan kode per 28 Desember 2026. Kalau berbeda dengan file itu, yang benar file itu.

**Tanda ◇** berarti usulan dari file ini, belum ada di docs. Kalau tandanya ada di nama baris atau judul kolom, seluruh isinya usulan. Teks lain di dalam tanda kutip sudah dipakai di aplikasi atau sudah ditetapkan di docs, jadi disalin apa adanya.

## 1. Ringkasan

**Leewayfarer** adalah perencana tabungan ke luar negeri di Pi Browser. User memilih kota dan tanggal berangkat. Aplikasi menghitung target dalam rupiah mengikuti kurs, lalu menjawab satu pertanyaan setiap hari: **"Berapa yang harus kusisihkan hari ini supaya tetap berangkat?"**

Aplikasi hanya menghitung. Uang user tetap di rekeningnya sendiri.

| Yang dibutuhkan | Jumlah |
|---|---|
| Halaman dengan alamat sendiri | 9 (S-01 sampai S-09) |
| Layar penuh tanpa alamat sendiri | 2: **Ubah perjalanan** (dibuka dari S-02) dan **Gerbang masuk** (muncul di halaman yang butuh login) |
| Tab di bawah | 2: Rencana dan Catatan |
| Jenis notifikasi HP | 3, dan yang digambar hanya teksnya |
| Gambar yang dibuat | 55, daftarnya di bagian 11. Wajib 40, Penting 14, Kalau sempat 1 |

### Perintah yang bisa ditempel ke Pencil

```text
Baca docs/16-design-brief.md. Gambar referensi terlampir.
Ambil gaya dari referensi: warna, huruf, sudut, jarak, bentuk kartu, dan ikon.
Ambil isi, fitur, teks, dan angka hanya dari file itu. Kalau referensi punya fitur
yang tidak ada di file, jangan digambar. Kalau bertentangan, bagian 2 yang menang.
Mulai dari putaran 1 di bagian 11 (K-01, S-01a, S-02a, S-03a), lalu berhenti
dan tunggu persetujuanku sebelum menggambar yang lain.
```

Referensi paling berguna kalau memuat tiga jenis layar: satu ringkasan dengan angka besar, satu formulir, dan satu daftar.

## 2. Aturan yang tidak boleh dilanggar

| No | Aturan |
|---|---|
| 1 | **Jangan terlihat seperti dompet atau bank.** Tidak ada saldo, kirim, terima, isi ulang, tarik, atau nomor rekening |
| 2 | **Bonus Pi terpisah dari target.** Tidak pernah dijumlahkan ke "terkumpul", persen, atau target. Kotaknya selalu memuat nilai, peringatan, jam harga, dan sumber sekaligus |
| 3 | **Layar teman hanya berisi persen.** Tidak ada rupiah, dan tidak ada peringkat, piala, atau juara |
| 4 | **Warna utama bukan ungu dan kuning khas Pi.** Logo Pi tidak dipakai sebagai identitas kita |
| 5 | **Login hanya dengan Pi**, dan hanya setelah tombol ditekan. Tidak ada email, kata sandi, Google, atau nomor HP |
| 6 | **S-01 langsung berisi hitungan.** Tidak ada layar pembuka, perkenalan geser, atau layar login di depannya |
| 7 | **Warna bukan satu-satunya penanda.** "Lebih lambat" selalu tertulis |
| 8 | **Kalimat tidak menyalahkan.** "12 hari lebih lambat", bukan "kamu boros" |
| 9 | Istilah kripto yang boleh hanya "Pi" dan "dompet" |
| 10 | Fitur member untuk user gratis dijelaskan dengan **satu kalimat dan tautan**. Tidak dibuat buram, digembok, atau menggoda |
| 11 | "Pembayaran Pi tidak bisa dikembalikan" selalu terbaca **sebelum** tombol bayar |
| 12 | Tidak ada dialog bawaan browser. Konfirmasi digambar di dalam layar |

**Jangan digambar**, walaupun ada di referensi: ikon lonceng dan kotak masuk notifikasi, foto profil, grafik harga Pi, grafik lingkaran pengeluaran, pemesanan tiket atau hotel, sambungan bank, hadiah atau poin, ekspor data, obrolan, kolom pencarian, dan halaman admin.

## 3. Cara memakai gambar referensi

| Ikut referensi | Ikut file ini |
|---|---|
| Warna, huruf, ketebalan, sudut, bayangan, jarak | Halaman, fitur, dan urutan isi |
| Bentuk kartu, tombol, kolom isian, tab, dan daftar | Teks dan angka |
| Gaya ikon dan ilustrasi | Aturan di bagian 2 dan ukuran di bagian 5 |
| Gerak dan peralihan | Keadaan kosong, memuat, dan gagal |

Padanan untuk bagian yang sering ada di referensi aplikasi keuangan atau perjalanan:

| Di referensi | Menjadi |
|---|---|
| Kartu saldo besar | "Hari ini sisihkan Rp50.000" di S-02, atau "Targetmu" di S-01 |
| Lingkaran atau batang target tabungan | Garis haluan (bagian 5) |
| Daftar transaksi | Daftar setoran di S-02, daftar catatan di S-03 |
| Tombol utama di tengah tab | Tidak dipakai. Tabnya dua dan rata |
| Deretan kartu yang digeser | Kartu perjalanan di S-02, kalau perjalanannya lebih dari satu |
| Kartu paket langganan | Isi dan harga member di S-04, hanya satu paket |
| Kartu destinasi berfoto | Pilihan kota berupa teks. Belum ada foto berizin di proyek, dan "Kota lain" tidak akan punya foto |
| Daftar kontak atau papan peringkat | Daftar anggota di S-07, tanpa peringkat |

## 4. Peta halaman dan fitur

### Halaman

| No | Halaman | Alamat | Tanpa login | Di kode per 28 Des |
|---|---|---|---|---|
| S-01 | Hitung target | `/` | Ya | Ada |
| S-02 | Rencana hari ini | `/trip/:id` | Tidak | Ada, tanpa bagian member |
| S-03 | Catatan | `/entries` | Tidak | Ada |
| S-04 | Member | `/member` | Isi dan harga bisa dilihat | Sedang dibuat |
| S-05 | Simulasi kurs | `/trip/:id/simulate` | Tidak, khusus member | Belum |
| S-06 | Pengaturan | `/settings` | Tidak | Ada, baru hapus akun |
| S-07 | Perjalanan bareng | `/group/:id` | Tidak | Belum |
| S-08 | Pratinjau undangan | `/join/:code` | Ya | Belum |
| S-09 | Kebijakan privasi | `/privacy` | Ya | Belum |

Halaman uji `/test-payment` sudah dihapus.

### Perpindahan

```text
S-01 Hitung target
 ├─ Simpan perjalanan ini ─► izin dari Pi ─► S-02
 ├─ Buka perjalananku ─────► izin dari Pi ─► S-02, atau pilih dulu kalau lebih dari satu
 └─ Kebijakan privasi ─────► S-09

Tab bawah: [ Rencana = S-02 ]  [ Catatan = S-03 ]
Ikon pengaturan di kepala layar ─► S-06

S-02 Rencana
 ├─ Aku sudah menabung ────► formulir di tempat
 ├─ Catat pengeluaran ─────► S-03
 ├─ Batas belanja, gratis ─► S-04 Member ─► layar bayar Pi ─► S-04
 ├─ Geser kartu ───────────► perjalanan lain, tetap di S-02
 ├─ Simulasi kurs ─────────► S-05 (user gratis ke S-04)
 ├─ Kartu "Berangkat bareng?" ─► menu berbagi HP ─► S-07
 └─ Ubah perjalanan ───────► formulir S-01 yang sudah terisi ─► S-02

Tautan undangan ─► S-08 ─► izin dari Pi ─► bayar 1 Pi ─► isi target sendiri ─► S-07
Notifikasi HP ───► S-02, S-03, atau S-07
```

### Semua fitur dan tempatnya

Siapa: **P** pengunjung tanpa login, **U** user gratis, **M** member atau masa coba.

| Fitur | Siapa | Halaman | Prioritas | Kode |
|---|---|---|---|---|
| Pilih kota, gaya, tanggal, lama, dan nabung per hari | P U M | S-01, Ubah perjalanan | Wajib | PLN-01 |
| Target dalam rupiah | P U M | S-01, S-02 | Wajib | PLN-02 |
| Rincian target, sumber angka, tanggal kurs | P U M | S-01, Ubah perjalanan | Wajib | PLN-03 |
| Ubah setiap angka biaya | P U M | S-01, Ubah perjalanan | Wajib | PLN-04 |
| Tombol perbarui kurs | P U M | S-01, S-02 | Wajib | PLN-05 |
| Setoran harian dan perkiraan tanggal tercapai | P U M | S-01, S-02 | Wajib | PLN-06 |
| Kota lain yang diisi sendiri | P U M | S-01, Ubah perjalanan | Penting | PLN-07 |
| Ubah dan hapus perjalanan | U M | Ubah perjalanan | Wajib | PLN-08 |
| Masuk dengan Pi | P | S-01, S-04, S-08, Gerbang masuk | Wajib | ACC-01 |
| Isian sebelum login ikut tersimpan | P | S-01 ke S-02 | Wajib | ACC-03 |
| Hapus akun | U M | S-06 | Wajib | ACC-04 |
| Pilih satu dari 10 bahasa | P U M | Kepala setiap layar, S-06 | Wajib | ACC-05 |
| Catat setoran | U M | S-02 | Wajib | SAV-01 |
| Persen dan tanggal berubah setelah setoran | U M | S-02 | Wajib | SAV-02 |
| Ubah dan hapus setoran | U M | S-02 | Wajib | SAV-03 |
| Catat beberapa transaksi dalam satu kalimat | U M | S-03 | Wajib | LOG-01 |
| Batalkan, ubah, dan hapus catatan | U M | S-03 | Wajib | LOG-02 |
| Pemasukan dan pengeluaran rutin | U M | S-03 | Wajib | LOG-03 |
| Daftar per bulan dengan total masuk dan keluar | U M | S-03 | Wajib | LOG-04 |
| Semua bulan lama bisa dibuka | U M | S-03 | Wajib | LOG-05 |
| Isi jumlah Pi yang bisa dipakai | P U M | S-01, Ubah perjalanan | Wajib | PIB-01 |
| Nilai rupiah dan hari yang dihemat | P U M | S-01, S-02 | Wajib | PIB-02 |
| Jam harga dan peringatan perkiraan | P U M | S-01, S-02 | Wajib | PIB-03 |
| Bonus disembunyikan kalau harga terlalu lama | P U M | S-01, S-02 | Penting | PIB-04 |
| Keterangan masa coba 7 hari | U | S-02, S-04 | Wajib | MEM-01 |
| Bayar Pi untuk member 30 hari | U M | S-04 | Wajib | MEM-02 |
| Kurs diperbarui sendiri setiap hari | M | S-02, tanggal kurs berubah | Wajib | MEM-03 |
| Kabar kalau kurs berubah besar | M | Notifikasi HP, S-02 | Penting | MEM-04 |
| Simulasi kurs | M | S-05 | Penting | MEM-05 |
| Batas belanja hari ini | M | S-02 | Wajib | MEM-06 |
| Perkiraan lebih cepat atau lambat dari pola belanja | M | S-02 | Wajib | MEM-07 |
| Lebih dari satu perjalanan | M | S-01, S-02 | Penting | MEM-08 |
| Setelah member habis, data tetap ada | U | S-02, S-04 | Wajib | MEM-09 |
| Ringkasan mingguan | M | Belum dijadwalkan, jangan digambar | Kalau sempat | MEM-10 |
| Buat perjalanan bareng | U M | S-02 ke S-07 | Penting | GRP-01 |
| Bagikan undangan | U M | S-02, S-07 | Penting | GRP-02 |
| Lihat undangan tanpa login | P U M | S-08 | Penting | GRP-03 |
| Bergabung dengan 1 Pi | U M | S-08 | Penting | GRP-04 |
| Lihat persen semua anggota | U M | S-07 | Penting | GRP-05 |
| Ingatkan teman yang tertinggal | U M | S-07, Notifikasi HP | Kalau sempat | GRP-06 |
| Keluar dari grup | U M | S-07 | Penting | GRP-07 |
| Pembayaran tertunda diselesaikan sendiri | U M | S-04 | Wajib | PAY-04 |
| Riwayat pembayaran | U M | S-04 | Penting | PAY-06 |
| Nyalakan dan matikan notifikasi | U M | S-06 | Penting | NTF-01 |
| Pengingat harian pukul 20.00 WIB | U M | Notifikasi HP | Penting | NTF-02 |

Berjalan di server dan tidak butuh gambar: ACC-02, PAY-01, PAY-02, PAY-03, PAY-05, NTF-03, JOB-01, JOB-02, JOB-03, JOB-04.

## 5. Ukuran, komponen, dan warna

### Ukuran

| Hal | Ketentuan |
|---|---|
| Lebar gambar | **360 piksel**, satu kolom. Di layar lebar isinya tetap di tengah, paling lebar 448 piksel |
| Jarak tepi | 16 piksel (angka awal) |
| Teks | Paling kecil 16 piksel, termasuk keterangan dan tab |
| Tombol dan area sentuh | Paling kecil 44 × 44 piksel. Tombol utama 48 piksel |
| Kontras teks | Paling rendah 4,5 banding 1 |
| Angka utama | Yang paling besar di layar, sekitar 40 piksel. Lebar digit tetap (*tabular*) |
| Jangkauan | Dipakai satu tangan. Tindakan utama tidak di pojok atas |
| Papan ketik | Kolom yang sedang diisi dan tombolnya tidak tertutup |
| Angka panjang | `Rp125.750.000` harus muat sebagai angka utama. Teks bahasa lain bisa 40% lebih panjang ◇ |
| Gerak | Hanya saat angka berubah, dan mati kalau HP memakai "kurangi gerakan" |
| Huruf | Pilih yang ada di Google Fonts. Sekarang: Overpass |

### Garis haluan, ciri khas aplikasi

Bagian ini **harus ada** walaupun tidak ada di referensi. Gayanya boleh menyesuaikan, artinya tidak.

```text
S-01, sumbu waktu                              Berangkat 5 Jun 2027
 hari ini ├─ ─ ─ ─ ─ laut ─ ─ ─ ─ ─ ● ─ ─ ─┤▓▓ daratan ▓▓│
                          Tercapai 11 Mei 2027

S-02, sumbu uang
 Rp0      ├━━━━━●─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┤▓▓ daratan ▓▓│
                20%                        100%
```

- **S-01:** daratan mulai di tanggal berangkat. Titik adalah hari tabungan tercapai. Titik di laut berarti lebih cepat, titik di daratan berarti terlambat.
- **S-02:** titik adalah persen terkumpul. Titik sampai di pantai saat 100%.
- Selalu dari kiri ke kanan, juga di bahasa Arab dan Urdu.
- Kalimat di bawahnya selalu mengatakan hal yang sama, jadi orang yang tidak memahami gambarnya tetap mengerti.

### Komponen (gambar K-01)

| Kelompok | Komponen | Keadaan yang digambar |
|---|---|---|
| Kerangka | Kepala layar: nama aplikasi, pilihan bahasa, ikon pengaturan | |
| | Tab bawah: Rencana dan Catatan | Dipilih, tidak dipilih |
| Tombol | Utama, kedua, teks, dan hapus | Biasa, mati, sedang proses |
| Isian | Uang dengan awalan `Rp`, `¥`, atau `Pi` | Kosong, terisi, aktif, salah |
| | Pilihan, tanggal | Pemilihnya memakai bawaan HP, jadi daftar dan kalendernya tidak digambar |
| | Penambah angka `−  5 hari  +` | Batas bawah, batas atas |
| | Catatan cepat dengan tombol "Catat" | Kosong, terisi, sebagian tidak terbaca |
| | Penggeser −10% sampai +10% | Di tengah, digeser |
| | Sakelar | Menyala, mati |
| Isi | Garis haluan versi waktu dan versi uang | Lebih cepat, terlambat, tercapai |
| | Kartu perjalanan | Satu kartu, dan dua kartu yang bisa digeser |
| | Kartu kecil Perjalanan bareng | Belum punya grup, sudah punya grup |
| | Baris rincian: nama, jumlah, isian, sumber | "Isianmu.", "Angka awal dari kami, bisa kamu ubah.", "Belum diisi." |
| | Baris daftar dengan tombol "Ubah" | Setoran, pengeluaran, pemasukan, rutin |
| | Formulir ubah di tempat: Simpan, Batal, Hapus | |
| | Kotak bonus Pi | Tampil, memuat, gagal, harga terlalu lama |
| | Baris anggota: nama, batang, persen | Kamu, teman, "sedikit tertinggal" |
| | Bagian yang bisa dibuka dan ditutup | Tertutup, terbuka |
| | Pengganti bulan `‹ Desember 2026 ›` | Panah kanan mati di bulan ini |
| Pesan | Lima bentuk pesan di bagian 8 | |

### Warna

Warna sekarang belum final (diputuskan di T-74), jadi boleh diganti mengikuti referensi. Beri nama variabel menurut **peran** di bawah, supaya mudah dipindah ke `src/app/globals.css`.

| Peran | Nama di kode | Sekarang | Dipakai untuk |
|---|---|---|---|
| Teks dan panel utama | `deep` | `#10293B` | Teks, panel angka, tombol utama |
| Latar layar | `shallow` | `#EDF4F7` | Latar semua layar |
| Laut dan pemisah | `strait` | `#8FB4C6` | Garis haluan, garis antarbaris |
| Tepi isian | `line` | `#55798C` | Pinggir kolom dan tombol kedua |
| Daratan dan bonus | `sand` | `#EAD9AB` | Daratan, kotak bonus Pi |
| Sesuai rencana | `starboard` | `#0A6B4B` | Titik tepat waktu, pemasukan |
| Terlambat dan hapus | `port` | `#B4232A` | Titik terlambat, pesan salah, tombol hapus |

Kesan yang dicari: **tenang dan jujur, seperti papan jadwal keberangkatan. Bukan aplikasi kripto.** Mode gelap tidak direncanakan.

## 6. Angka contoh

Semua gambar memakai angka ini, dengan hari ini **27 Desember 2026**. Dihitung dengan `src/core/`, jadi saling cocok. Pencil jangan mengarang angka lain.

**Contoh pembuka**, untuk S-01 yang belum diubah:

| | |
|---|---|
| Isian | Osaka, Sedang, berangkat 5 Juni 2027, 5 hari, nabung Rp100.000 per hari, terkumpul Rp2.000.000 |
| Kurs | "¥1 = Rp113,76, kurs 27 Des" |
| Target, belum termasuk tiket | **Rp15.409.000** |
| Rincian | Di sana Rp14.675.040 (¥25.800 per hari), tiket Rp0, biaya lain Rp0, cadangan 5% Rp733.960 |
| Hasil | Tercapai 135 hari lagi (11 Mei 2027), 25 hari lebih cepat. Supaya pas: Rp84.000 per hari |
| Kalau nabung Rp50.000 | Tercapai 269 hari lagi (22 September 2027), 109 hari lebih lambat |
| Bonus 500 Pi | Rp525.000, 6 hari lebih cepat |

**Contoh perjalanan tersimpan**, untuk S-02 sampai S-05:

| | |
|---|---|
| Target | **Rp10.000.000**: di sana Rp4.550.400 (¥8.000 per hari, "Isianmu."), tiket Rp4.500.000, biaya lain Rp473.000, cadangan Rp476.600 |
| Terkumpul | Rp2.000.000, 20%. Setoran Rp50.000 pada 24, 25, dan 26 Desember, ditambah tabungan awal Rp1.850.000 |
| Hari ini | Sisihkan **Rp50.000**. Berangkat 160 hari lagi, tercapai pas |
| Bonus Pi | 500 Pi ≈ Rp525.000, 10 hari lebih cepat, harga per 27 Des 2026, 15.00 |
| Batas belanja | **Rp80.000**. Setelah mencatat Rp55.000, sisanya Rp25.000. Kalau hari ini belanja Rp100.000, batas besok Rp75.000 |
| Pola belanja | 12 hari lebih lambat, dari 14 hari yang dicatat |
| Bulan ini di S-03 | Masuk Rp6.500.000, keluar Rp4.605.000 |
| Rutin | Gaji +Rp6.500.000, kos Rp1.500.000, cicilan motor Rp1.000.000 |
| Member | Masa coba sampai 3 Januari 2027. Kalau membayar sekarang: sampai 2 Februari 2027 |

**Perjalanan kedua**, hanya untuk S-02j: Tokyo, berangkat 10 Okt 2027 (287 hari lagi), terkumpul Rp4.000.000 dari Rp6.702.000 (59%), hari ini sisihkan Rp9.500, target belum termasuk tiket. Dengan dua perjalanan, batas belanja menjadi Rp21.000.

**Grup di S-07 dan S-02m** memakai keadaan beberapa bulan kemudian: kamu 45%, rani 38%, budi 19%, rata-rata 34%.

Penulisan: `Rp10.000.000` tanpa spasi, tanggal `5 Jun 2027`, persen tanpa desimal.

## 7. Isi setiap halaman

Isi ditulis urut dari atas ke bawah. Urutannya penting, bentuknya bebas mengikuti referensi. Keterangan "gambar" menunjuk kode di bagian 11.

### S-01. Hitung target

**Tujuan:** pengunjung melihat targetnya dalam 30 detik, tanpa login dan tanpa mengetik. Juri melihat layar ini lebih dulu.

| Urutan | Isi | Teks |
|---|---|---|
| 1 | Kepala layar | "Leewayfarer", pilihan bahasa, ikon pengaturan |
| 2 | Judul | "Mau berangkat ke mana?" lalu "Isi rencanamu. Angka awalnya hanya contoh." |
| 3 | Enam isian, dua kolom | "Kota" (Tokyo, Osaka, Singapura, Hong Kong, Taipei, Sydney), "Gaya" (Hemat, Sedang), "Berangkat", "Lama" (1 sampai 90 hari), "Nabung per hari", "Sudah terkumpul" |
| 4 | **Panel hasil** | "Targetmu, belum termasuk tiket", angka target, baris kurs, garis haluan, "Tercapai 135 hari lagi, 25 hari lebih cepat.", "Supaya pas, sisihkan Rp84.000 per hari." |
| 5 | Rincian, tertutup | "Lihat rinciannya" |
| 6 | Bonus Pi, tertutup | "Punya Pi? Lihat bonusnya" |
| 7 | Penjelasan | "Uangmu tetap di rekeningmu sendiri. Kami hanya menghitung." Harus mudah terlihat, karena orang sering mengira uangnya disimpan aplikasi |
| 8 | Tombol utama | "Simpan perjalanan ini" |
| 9 | Tombol teks | "Buka perjalananku" untuk user lama, "Kebijakan privasi" ◇ |

- Angka berubah saat isian berubah. **Tidak ada tombol "Hitung".** Panel hasil sebisanya masih terlihat saat mengisi.
- Hong Kong dan Sydney hanya punya gaya Sedang.
- Kalau harga tiket sudah diisi di rincian, judul panel menjadi "Targetmu".
- Tab bawah tidak tampil di sini.

**Rincian terbuka (S-01c).** Setiap baris punya nama, jumlah, isian, dan sumber:

| Baris | Isian | Keterangan |
|---|---|---|
| "Biaya di sana, 5 hari" | "Biaya per orang per hari", awalan `¥` | Arti gaya yang dipilih, masa data, catatan, nama sumber dan lisensinya sebagai tautan, "Dibaca 27 Des 2026.". Kalau diubah user: "Isianmu." dan tombol "Pakai angka kami lagi" |
| Baris kurs | Tombol "Perbarui kurs" | "Sumber kurs: Frankfurter" |
| "Tiket pulang-pergi" | "Harga tiket pulang-pergi" | "Belum diisi." atau "Isianmu." |
| "Biaya lain" | Jumlah | "Misalnya visa, asuransi, dan oleh-oleh." |
| "Cadangan" | Penambah angka 0% sampai 20% | "Untuk selisih antara kurs acuan dan harga beli di bank atau money changer. Sudah termasuk pembulatan." |
| "Targetmu" | | Jumlah semuanya |

Sumber dan lisensi adalah syarat pemakaian data. Boleh kecil dan rapi (tetap 16 piksel), tidak boleh hilang.

**Bonus Pi terbuka (S-01d).** Isian "Pi yang bisa kamu pakai", keterangan "Pi yang masih terkunci tidak dihitung.", lalu kotak bonus:

1. "500 Pi ≈ Rp525.000"
2. "Kalau dipakai, tercapai 6 hari lebih cepat."
3. "Perkiraan. Harga Pi bisa naik atau turun."
4. "Bonus ini tidak mengurangi targetmu."
5. "Harga Pi per 27 Des 2026, 15.00. Sumber harga: CoinGecko"

**Keadaan lain**

| Keadaan | Yang tampil | Gambar |
|---|---|---|
| Terlambat | Titik di daratan, "Tercapai 269 hari lagi, 109 hari lebih lambat." | S-01b |
| Kurs diambil | "Mengambil kurs…" di panel hasil. Ukuran panel tidak berubah | S-01e |
| Kurs gagal | "Kurs belum bisa diambil, jadi target belum bisa dihitung." dan "Coba lagi" | S-01e |
| Browser biasa, setelah menekan simpan | "Buka Leewayfarer di Pi Browser untuk masuk." Ini ajakan, bukan error. Isian tetap ada | S-01f |
| Punya lebih dari satu perjalanan | "Pilih perjalanan yang mau dibuka." lalu daftar: kota, tanggal, persen | S-01g |
| Kota lain | Isian nama kota, mata uang, dan biaya per hari. Pilihan gaya hilang ◇ | S-01h |
| Sudah terkumpul semua | "Targetmu tercapai." menggantikan garis haluan | Teks saja |
| Nabung per hari Rp0 | Hanya "Supaya pas, sisihkan …", tanpa garis haluan | Teks saja |
| Sudah punya satu perjalanan gratis | "Akun gratis bisa menyimpan satu perjalanan, dan kamu sudah punya satu." dan tautan ke S-04 ◇ | Teks saja |

### S-02. Rencana hari ini

**Tujuan:** menjawab "berapa hari ini?" dalam satu lirikan. Layar yang paling sering dibuka.

| Urutan | Isi | Teks | Siapa |
|---|---|---|---|
| 1 | Pita kabar kurs, kalau ada | "Yen naik 5%. Targetmu bertambah Rp239.000." dan tombol tutup | M |
| 2 | **Kartu perjalanan** | "Osaka", "160 hari lagi, berangkat 5 Jun 2027", "Hari ini sisihkan", **Rp50.000**, garis haluan, "20% terkumpul", "Rp2.000.000 dari Rp10.000.000", "Tercapai 160 hari lagi, pas tanggal berangkat.", "Dengan menabung Rp50.000 per hari." | Semua |
| 3 | Tombol utama | "Aku sudah menabung" | Semua |
| 4 | **Batas belanja** | "Hari ini masih boleh belanja", **Rp80.000**, "Dengan pola ini, kamu berangkat 12 hari lebih lambat.", "Berdasarkan 14 hari yang kamu catat." | M |
| 5 | Tautan | "Catat pengeluaran" ke S-03 | Semua |
| 6 | Kotak bonus Pi | Sama seperti S-01d, dengan "10 hari lebih cepat". Tampil hanya kalau jumlah Pi diisi | Semua |
| 7 | "Setoran" | Baris tanggal, jumlah, "Ubah". Baris terakhir "Tabungan awal", tanpa "Ubah" | Semua |
| 8 | Kurs | "¥1 = Rp113,76, kurs 27 Des", "Perbarui kurs", dan di sebelahnya "Simulasi kurs" ◇ | Semua |
| 9 | **Kartu kecil Perjalanan bareng** | "Berangkat bareng?" ◇, "Ajak teman dan lihat kemajuan bersama dalam persen." ◇, "Ajak teman" | Semua |
| 10 | Tindakan lain | "Ubah perjalanan", "Buat perjalanan baru" | Semua |
| 11 | Keterangan | "Masa coba member gratis sampai 3 Jan 2027.", tautan "Member" ke S-04, "Uangmu tetap di rekeningmu sendiri. Kami hanya menghitung." | Semua |
| 12 | Tab bawah | Rencana aktif | Semua |

**Kartu perjalanan digeser ke samping (S-02j)**, kalau perjalanannya lebih dari satu:

- Isi baris 2 menjadi satu kartu per perjalanan. Tepi kartu berikutnya terlihat sedikit, supaya jelas bisa digeser. Di bawahnya ada titik penanda yang juga bisa ditekan ◇
- Kalau hanya satu perjalanan: kartunya selebar layar, tanpa titik.
- Menggeser juga mengganti bonus Pi, setoran, kurs, dan kartu Perjalanan bareng di bawahnya.
- **Batas belanja tidak ikut berganti**, karena dihitung dari semua perjalanan. Perkiraannya hanya untuk perjalanan terdekat, jadi nama kotanya ditulis: "Dengan pola ini, kamu berangkat ke Osaka 12 hari lebih lambat." ◇
- Di bahasa Arab dan Urdu arah gesernya dibalik.

**Kartu kecil Perjalanan bareng.** Bukan fitur utama, jadi ukurannya kecil, letaknya di bawah, dan warnanya bukan warna tombol utama. Tetapi tidak disembunyikan: selalu ada, juga untuk user gratis. Setelah punya grup, isinya menjadi "Osaka bareng", "3 orang, rata-rata 34%" ◇, dan menekannya membuka S-07 (S-02m).

**Dua perkiraan yang harus terlihat berbeda.** Kartu perjalanan menghitung dari *rencana* user (Rp50.000 per hari). Batas belanja menghitung dari *pola belanja* yang ia catat. Pisahkan jelas, supaya "pas tanggal berangkat" dan "12 hari lebih lambat" tidak terbaca bertentangan.

**Keadaan lain**

| Keadaan | Yang tampil | Gambar |
|---|---|---|
| Gratis | Bagian 4 diganti satu kalimat: "Member bisa melihat batas belanja hari ini, dan apakah pola belanjanya membuat berangkat lebih lambat." ◇ dan tautan "Lihat isi member" | S-02b |
| Mencatat setoran | Formulir di tempat tombol: "Jumlah" sudah terisi Rp50.000, "Tanggal" hari ini, "Simpan", "Batal". Cukup dua ketukan | S-02c |
| Mengubah setoran | Formulir yang sama di baris itu, ditambah "Hapus" | S-02c |
| Sudah menabung hari ini | "Hari ini kamu sudah mencatat Rp50.000." di bawah angka hari ini | Teks saja |
| Belum ada gaji rutin | "Isi gajimu dulu supaya batas belanja bisa dihitung" dan tautan ke S-03. Tanpa angka tebakan | S-02d |
| Catatan kurang dari 7 hari | "Catat 4 hari lagi untuk melihat perkiraan" | S-02d |
| Belanja bulan ini lewat rencana | "Belanja bulan ini sudah lewat Rp250.000 dari rencana" | S-02e |
| Belanja hari ini lewat batas | "Batas hari ini sudah terpakai. Besok kamu boleh belanja Rp75.000." Di hari terakhir bulan: "Batas hari ini sudah terpakai. Besok mulai hitungan bulan baru." | S-02e |
| Pola belanja tidak menyisakan apa pun | "Dengan pola ini, tabungannya belum bertambah." Tanpa angka hari | Teks saja |
| Target tercapai | "Targetmu tercapai." sebagai ucapan singkat, titik di pantai, dan "Buat perjalanan baru". Bonus Pi hilang | S-02f |
| Tanggal berangkat tiba atau lewat | "Tanggal berangkatmu sudah tiba atau lewat." dan "Ubah perjalanan" | S-02g |
| Hanya bisa dilihat: member habis, semua perjalanan selain yang tertua | "Perjalanan ini hanya bisa dilihat, karena masa membermu sudah habis." dan "Lihat isi member". Tombol setoran, ubah, dan perbarui kurs hilang | S-02h |
| Tiket belum diisi | "Target ini belum termasuk tiket." | Teks saja |

### Ubah perjalanan (dari S-02)

Formulir S-01 yang sudah terisi (S-02k), dengan perbedaan ini:

- Judul "Ubah perjalanan", lalu "Menyimpan juga memakai kurs terbaru. Setoranmu tidak berubah."
- "Sudah terkumpul" menjadi "Tabungan awal".
- Tombol utama "Simpan perubahan", lalu "Batal".
- Tombol hapus "Hapus perjalanan ini". Setelah ditekan, muncul kotak di dalam layar: "Hapus perjalanan ke Osaka beserta setorannya? Ini tidak bisa dibatalkan." dengan "Ya, hapus" dan "Batal" (S-02l).

### S-03. Catatan

**Tujuan:** mencatat dalam satu kalimat, secepat mengirim pesan.

| Urutan | Isi | Teks |
|---|---|---|
| 1 | Judul | "Catatan" |
| 2 | **Isian cepat** dan tombol | Label "Catat belanja atau pemasukan", contoh isi "kopi 20rb, makan 35rb", tombol "Catat", petunjuk "Pisahkan dengan koma. Awali pemasukan dengan +, misalnya +5jt." Langsung aktif saat layar dibuka |
| 3 | Pesan hasil | "Catatan tersimpan: 2." dan "Batalkan". Tetap ada sampai catatan berikutnya ditulis |
| 4 | Bulan | `‹ Desember 2026 ›`, "Pemasukan" Rp6.500.000, "Pengeluaran" Rp4.605.000 |
| 5 | Daftar per hari | "Hari ini": kopi, Makan, Rp20.000. makan, Makan, Rp35.000. Lalu hari sebelumnya. Setiap baris: keterangan, kategori, jumlah, "Ubah" |
| 6 | "Rutin tiap bulan" | Petunjuk "Misalnya gaji atau kos. Diisi sekali, dihitung setiap bulan. Perubahan berlaku mulai bulan ini.", daftarnya, dan "Tambah catatan rutin" |
| 7 | Tab bawah | Catatan aktif |

- Kategori: Makan, Transportasi, Belanja, Tagihan, Hiburan, Kesehatan, Lainnya. Butuh **tujuh ikon** kalau referensinya memakai ikon.
- Pemasukan diawali `+`, bukan hanya berwarna hijau.
- Daftar di gambar boleh terpotong. Total bulan mencakup catatan yang tidak terlihat.

| Keadaan | Yang tampil | Gambar |
|---|---|---|
| Sebagian tidak terbaca | "Jumlahnya belum ada: parkir." Kata itu tetap di kolom isian. Yang terbaca tetap tersimpan | S-03b |
| Jumlah ditebak ribuan | "Cek lagi, kami menganggapnya ribuan." di baris itu | S-03b |
| Ubah catatan | "Jumlah", "Tanggal", "Jenis" (Pengeluaran, Pemasukan), "Kategori", "Keterangan", lalu Simpan, Batal, Hapus | S-03c |
| Tambah catatan rutin | Formulir yang sama tanpa tanggal dan tanpa Hapus | S-03d |
| Bulan ini kosong | "Belum ada catatan bulan ini." Kolom isian tetap yang utama | S-03e |
| Bulan lama | Panah kanan menyala. Catatan rutin hanya bisa dilihat, tanpa "Ubah" dan "Tambah" | S-03f |
| Setelah dibatalkan | "Catatan tadi dibatalkan." | Teks saja |

### S-04. Member

**Tujuan:** orang tahu persis apa yang ia dapat, berapa, dan sampai kapan, sebelum membayar.

| Urutan | Isi | Teks |
|---|---|---|
| 1 | Judul | "Member" |
| 2 | Status | "Masa coba member gratis sampai 3 Jan 2027." |
| 3 | Isi member, paling banyak lima baris | "Member bisa menyimpan dan mengubah lebih dari satu perjalanan." |
| | | "Tahu berapa yang masih boleh dibelanjakan hari ini." ◇ |
| | | "Lihat kalau pola belanjamu membuat berangkat lebih cepat atau lebih lambat." ◇ |
| | | "Kurs dan target diperbarui sendiri setiap hari." ◇ |
| | | "Diberi tahu kalau targetmu berubah besar, dan bisa mencoba simulasi kurs." ◇ |
| 4 | Yang tetap gratis | "Mencatat, melihat riwayat, dan memperbarui kurs dengan tombol tetap gratis." |
| 5 | Harga | "10 Pi untuk 30 hari" |
| 6 | Tanggal habis | "Kalau membayar sekarang, member aktif sampai 2 Feb 2027." |
| 7 | **Peringatan, tepat di atas tombol** | "Pembayaran Pi tidak bisa dikembalikan. Tidak diperpanjang otomatis." |
| 8 | Tombol utama | "Bayar 10 Pi" |
| 9 | "Riwayat pembayaran" | Baris: 27 Des 2026, "Member Leewayfarer, 30 hari", "10 Pi". Kosong: "Belum ada pembayaran." |

Di aplikasi, baris di nomor 3 hanya muncul kalau fiturnya sudah bisa dipakai. Sekarang baru satu, jadi susunannya harus tetap rapi dengan satu sampai lima baris.

| Keadaan | Yang tampil | Gambar |
|---|---|---|
| Masa coba | Seperti di atas | S-04a |
| Member aktif, tepat setelah membayar | "Member aktif sampai 2 Feb 2027." dan baris baru di riwayat. Tombol tetap ada, dan membayar lagi menambah 30 hari: "Kalau membayar sekarang, member aktif sampai 4 Mar 2027." | S-04b |
| Sudah habis | "Masa member berakhir 2 Feb 2027. Semua datamu tetap ada." | S-04c |
| Menunggu konfirmasi | "Menunggu Pi. Jangan tutup layar ini.", lalu "Pembayaranmu sedang diselesaikan…" Tombol mati | S-04d |
| Belum masuk | Isi dan harga terlihat. Nomor 6 sampai 8 diganti "Masuk dengan Pi untuk melihat masa membermu dan membayar." dan tombol "Masuk dengan Pi". Tanpa riwayat | S-04e |
| Tertunda | "Pembayaranmu sedang diperiksa. Jangan membayar lagi dulu." Tombol bayar diganti "Periksa lagi" | S-04f |
| Pembayaran ditutup | "Pembayaran belum dibuka. Kami menunggu Pi menyetujui dompet aplikasi kami." menggantikan nomor 6 sampai 8 | S-04g |
| Gagal | "Pembayaran belum berhasil. Coba lagi sebentar lagi." di bawah tombol | Teks saja |
| Versi uji (Staging) | "Ini versi uji. Pembayarannya memakai Test Pi, yang tidak bernilai." di atas tombol | Teks saja |
| Dibatalkan user | Kembali seperti semula, tanpa pesan | Tidak digambar |

Layar konfirmasi pembayaran milik Pi dan muncul sendiri, jadi tidak digambar.

### S-05. Simulasi kurs

Dibuka dari S-02, khusus member.

1. Judul "Simulasi kurs" ◇ dan nama perjalanan.
2. Penggeser dari −10% sampai +10%, dengan angka besar "+5%" dan "¥1 = Rp119,45".
3. Tiga hasil, masing-masing dengan selisihnya:

| | Sekarang | Kurs +5% | Kurs −5% |
|---|---|---|---|
| Target | Rp10.000.000 | Rp10.239.000, naik Rp239.000 | Rp9.761.000, turun Rp239.000 |
| Setoran harian | Rp50.000 | Rp51.500, naik Rp1.500 | Rp49.000, turun Rp1.000 |
| Tercapai | 5 Jun 2027 | 10 Jun 2027, 5 hari lebih lambat | 1 Jun 2027, 4 hari lebih cepat |

4. Tulisan tetap yang tidak bisa ditutup: "Ini simulasi, bukan ramalan."

Tidak ada tombol simpan, karena simulasi tidak mengubah rencana. Tidak ada grafik kurs.

### S-06. Pengaturan

| Urutan | Baris | Isi |
|---|---|---|
| 1 | Akun | "Masuk sebagai rani." |
| 2 | Bahasa | 10 pilihan, ditulis dalam bahasanya sendiri |
| 3 | Notifikasi | Satu sakelar. "Kabar kurs dan pengingat pukul 20.00 WIB. Paling banyak satu per hari." ◇ |
| 4 | Member ◇ | Status dan tautan ke S-04 |
| 5 | Catatan rutin | Tautan ke S-03 |
| 6 | Kebijakan privasi | Tautan ke S-09 |
| 7 | Sumber data | Frankfurter (kurs), CoinGecko (harga Pi), dan lembaga statistik setiap kota |
| 8 | "Hapus akunku" | Terpisah dari yang lain, memakai warna hapus |

**Notifikasi:** mati sejak awal. Saat dinyalakan, Pi meminta izin. Kalau ditolak, sakelar kembali mati dengan "Izin notifikasi belum diberikan di Pi." ◇ Hanya ada satu sakelar, tidak per jenis.

**Hapus akun (S-06b):** "Semua perjalanan, setoran, dan catatanmu langsung terhapus, dan sisa masa membermu hilang. Ini tidak bisa dibatalkan.", "Yang kami simpan hanya penanda tanpa nama bahwa masa coba gratismu sudah dipakai, dan catatan pembayaran tanpa namamu.", isian "Ketik HAPUS untuk melanjutkan", dan tombol yang mati sampai katanya cocok.

**Selesai (S-06c):** "Akunmu dan semua datanya sudah dihapus." dan "Buat perjalanan baru". Tanpa tab bawah.

### S-07. Perjalanan bareng

Dibuka dari kartu kecil di S-02. Tab bawah tetap tampil, dengan Rencana aktif ◇

1. Judul "Osaka bareng · Juni 2027" dan "Rata-rata 34%".
2. Daftar anggota: nama pengguna Pi, batang, persen. Diri sendiri paling atas sebagai "kamu", lalu urut nama. Paling banyak 10 orang.
3. Pada anggota yang tertinggal: "sedikit tertinggal", dan tombol "Ingatkan" (kalau sempat). Setelah ditekan, tombolnya mati sampai besok: "Sudah diingatkan hari ini" ◇
4. "Teman tidak melihat jumlah uangmu". Selalu ada.
5. Tombol utama "Ajak teman". Membuka menu berbagi HP, yang tidak digambar.
6. Tombol teks "Keluar dari grup" ◇

| Keadaan | Yang tampil | Gambar |
|---|---|---|
| Baru dibuat | Hanya "kamu", dan ajakan membagikan undangan: "Belum ada teman yang bergabung. Teman membayar 1 Pi sekali, kamu tidak membayar." ◇ | S-07b |
| Keluar dari grup | Kotak di dalam layar: "Keluar dari grup Osaka? Persenmu hilang dari layar teman. Perjalananmu tetap ada." ◇ | S-07c |
| Grup penuh | "Ajak teman" mati, "Grup sudah berisi 10 orang." ◇ | Teks saja |

### S-08. Pratinjau undangan

Dibuka dari tautan, sering dari browser biasa, dan oleh orang yang belum mengenal aplikasi ini.

1. "Leewayfarer" dan satu kalimat tentang aplikasinya: "Hitung berapa yang harus disisihkan setiap hari supaya kamu benar-benar berangkat." ◇
2. "Kamu diajak ke Osaka" ◇, "Juni 2027", "3 orang sudah bergabung" ◇. **Tanpa nama siapa pun.**
3. Yang didapat ◇: "Perjalanan sendiri dengan target yang kamu atur.", "Lihat kemajuan semua orang dalam persen.", "Teman tidak melihat jumlah uangmu."
4. "Bergabung 1 Pi, dibayar sekali. Pembayaran Pi tidak bisa dikembalikan." ◇
5. Tombol utama "Bayar 1 Pi dan bergabung" ◇
6. Tautan "Kebijakan privasi" ◇

| Keadaan | Yang tampil | Gambar |
|---|---|---|
| Grup penuh | "Grup ini sudah berisi 10 orang." ◇ dan "Hitung targetmu sendiri" ◇ ke S-01 | S-08b |
| Kode salah | "Undangan ini tidak berlaku." ◇ dan tautan yang sama | Susunan S-08b |
| Sudah menjadi anggota | "Kamu sudah bergabung." ◇ dan tombol ke S-07 | Susunan S-08b |
| Browser biasa, setelah menekan tombol | "Buka Leewayfarer di Pi Browser untuk masuk." | Teks saja |

**Setelah membayar (S-08c).** Teman mengisi targetnya dulu, baru melihat grup. Formulir S-01 dengan perbedaan ini:

- Judul "Atur targetmu" ◇, lalu "Kamu sudah bergabung. Isi sisanya supaya persenmu benar." ◇
- Kota dan tanggal sudah terisi dari undangan.
- Tombol utama "Simpan dan lihat grup" ◇ ke S-07.
- Kalau ditutup sebelum disimpan, ia tetap anggota. Ajakan "Atur targetmu" muncul di S-07 ◇

### S-09. Kebijakan privasi

Halaman bacaan: judul, tanggal, sub-judul, paragraf, dan dua tabel yang harus terbaca di 360 piksel. Isinya dari [privacy-policy.md](privacy-policy.md). Bisa dibuka tanpa login, jadi tanpa tab bawah.

### Gerbang masuk

Muncul saat S-02, S-03, S-05, S-06, atau S-07 dibuka langsung, dan saat sesi hilang. **Di iPhone ini sering terjadi**, jadi harus terasa seperti pintu masuk biasa, bukan error.

| Gambar | Isi |
|---|---|
| G-01 Minta masuk | "Masuk dengan Pi untuk membuka perjalananmu.", tombol "Masuk dengan Pi", tautan "Buat perjalanan baru". Di S-03: "Masuk dengan Pi untuk membuka catatanmu." |
| G-02 Memuat | Bentuk kasar halaman yang dituju, dengan "Membuka perjalananmu…" |
| G-03 Gagal | "Perjalananmu belum bisa dibuka." dan "Coba lagi". Kalau tidak ada: "Perjalanan ini tidak ada di akunmu." tanpa "Coba lagi" |

## 8. Notifikasi dan pesan

### Notifikasi HP

Dikirim lewat Pi. **Bentuknya milik Pi dan HP**, jadi yang kita tentukan hanya judul, isi, dan layar yang dibuka. Gambar N-01 cukup satu contoh untuk melihat panjang teksnya.

| Jenis | Kapan | Judul ◇ | Isi | Membuka |
|---|---|---|---|---|
| Kabar kurs (member) | Target berubah 2% atau lebih. Paling sering sekali per tiga hari | "Kurs yen berubah" | "Yen naik 5%. Targetmu bertambah Rp239.000." | S-02 |
| Pengingat harian | 20.00 WIB, kalau hari itu belum ada catatan atau setoran | "Sudah mencatat hari ini?" | "Satu kalimat cukup, misalnya: kopi 20rb." ◇ | S-03 |
| Diingatkan teman (kalau sempat) | Teman menekan "Ingatkan". Sekali per hari per teman | "Osaka menunggu" | "rani mengingatkanmu untuk lanjut menabung." ◇ Tanpa angka | S-07 |

Paling banyak satu notifikasi otomatis per hari. Tidak ada notifikasi untuk promosi, pembayaran, atau member yang hampir habis.

Notifikasi bisa saja tidak sampai, jadi kabar kurs **selalu tampil di dua tempat**: notifikasi HP, dan pita di atas S-02 (S-02i). Pitanya tetap muncul walaupun notifikasi dimatikan ◇

### Lima bentuk pesan di dalam aplikasi

| Bentuk | Dipakai untuk | Aturan |
|---|---|---|
| **1. Teks di tempat** | Hasil atau kegagalan sebuah tombol atau isian | Tepat di bawah yang ditekan. Tidak hilang sendiri |
| **2. Baris berhasil dengan "Batalkan"** | Catatan tersimpan di S-03 | Tetap ada sampai catatan berikutnya ditulis |
| **3. Kotak konfirmasi** | Hapus perjalanan, keluar dari grup | Di dalam layar. Tombol hapus dan "Batal" berjarak |
| **4. Pita kabar** | Kurs berubah besar | Di atas isi S-02, bisa ditutup |
| **5. Layar penuh** | Gerbang masuk, akun terhapus | Selalu ada satu jalan keluar |

Tidak ada pesan melayang yang hilang sendiri, karena mudah terlewat.

Saat menunggu, teks tombol berubah dan tombolnya mati: "Menyimpan…", "Menunggu Pi…", "Mengambil kurs…", "Menghapus…".

### Pesan gagal

| Kejadian | Teks |
|---|---|
| Gagal menyimpan | "Belum tersimpan. Isianmu masih ada. Coba lagi sebentar lagi." |
| Gagal menghapus | "Belum terhapus. Coba lagi sebentar lagi." |
| Gagal masuk | "Belum bisa masuk. Coba lagi sebentar lagi." |
| Terlalu sering masuk | "Terlalu banyak percobaan. Coba lagi 10 menit lagi." |
| Kurs terbaru gagal | "Kurs terbaru belum bisa diambil. Kurs 27 Des tetap dipakai." |
| Kurs berhasil diperbarui | "Ini kurs terbaru yang tersedia." |
| Harga Pi gagal | "Harga Pi belum bisa diambil." dan "Coba lagi" |
| Harga Pi terlalu lama | "Harga Pi terakhir lebih lama dari 48 jam, jadi bonusnya belum ditampilkan." |
| Tanggal sudah lewat | "Pilih tanggal berangkat mulai besok supaya bisa dihitung." |

## 9. Bahasa

- Semua gambar dalam **bahasa Indonesia**, kecuali dua gambar uji di bawah.
- **S-01i, Inggris.** Juri membaca versi ini. Teksnya di `src/i18n/en.json`.
- **S-01j, Arab.** Seluruh susunan dibalik dari kanan ke kiri, kecuali garis haluan dan jumlah uang. Teksnya di `src/i18n/ar.json`. Angka tetap 0 sampai 9.
- Bahasa lain: Mandarin, Hindi, Spanyol, Prancis, Bengali, Portugis, Urdu. Tidak digambar, tetapi teks tidak boleh terkunci di lebar tertentu.
- Teks tidak menjadi bagian dari gambar atau ikon, supaya bisa diterjemahkan.

## 10. Aset di luar layar

| Kode | Aset | Ketentuan |
|---|---|---|
| A-01 | Logo | 1024 × 1024 piksel, PNG atau JPG. Tanpa logo Pi, bukan ungu dan kuning khas Pi. Terbaca di ukuran 48 piksel ◇. Ide dari namanya: angin, haluan kapal, dan pengembara |
| A-02 | Bingkai gambar pratinjau listing | Satu bingkai untuk lima gambar, berisi satu kalimat Inggris dan tempat tangkapan layar. **Isinya tangkapan layar aplikasi yang jadi**, bukan gambar desain. Ukuran akhirnya dicek di halaman listing Pi |

Kalimat A-02: "Your target follows the exchange rate" (S-01), "Know what to save today" (S-02), "One line is enough" (S-03), "See how your Pi could help" (bonus Pi), "Go together, share only the percent" (S-07).

Ikon yang dibutuhkan: pengaturan, dua tab, panah bulan, buka dan tutup, tutup, tambah, kurang, berbagi, dan tujuh kategori.

## 11. Daftar gambar

Urutan kerja:

1. **Putaran 1, kunci gayanya:** K-01, S-01a, S-02a, S-03a. Berhenti dan minta persetujuan.
2. **Putaran 2:** sisanya yang Wajib. Dahulukan S-04, karena layarnya sedang dibuat di kode (T-43), lalu S-02d dan S-02e (T-50, T-51).
3. **Putaran 3:** yang Penting.
4. **Putaran 4:** Kalau sempat.

Beri nama gambar sesuai kodenya, misalnya `S-02a Rencana, member`.

| Kode | Gambar | Prioritas |
|---|---|---|
| K-01 | Lembar komponen dan warna | Wajib |
| S-01a | Hitung target, awal | Wajib |
| S-01b | Hitung target, terlambat | Wajib |
| S-01c | Rincian terbuka | Wajib |
| S-01d | Bonus Pi terbuka | Wajib |
| S-01e | Kurs sedang diambil, dan gagal | Wajib |
| S-01f | Ajakan membuka Pi Browser | Wajib |
| S-01g | Pilih perjalanan | Penting |
| S-01h | Kota lain | Penting |
| S-01i | Bahasa Inggris | Wajib |
| S-01j | Bahasa Arab | Wajib |
| S-01k | Layar lebar 1280 piksel | Kalau sempat |
| S-02a | Rencana, member | Wajib |
| S-02b | Rencana, gratis | Wajib |
| S-02c | Mencatat setoran | Wajib |
| S-02d | Member, gaji atau catatan belum cukup | Wajib |
| S-02e | Belanja lewat rencana | Wajib |
| S-02f | Target tercapai | Wajib |
| S-02g | Tanggal berangkat lewat | Wajib |
| S-02h | Hanya bisa dilihat | Penting |
| S-02i | Pita kabar kurs | Penting |
| S-02j | Dua perjalanan, kartu digeser | Penting |
| S-02k | Ubah perjalanan | Wajib |
| S-02l | Hapus perjalanan, ditanya dulu | Wajib |
| S-02m | Kartu Perjalanan bareng, sudah punya grup. Cukup bagian bawah layar | Penting |
| S-03a | Catatan, setelah mencatat dua | Wajib |
| S-03b | Sebagian tidak terbaca, dan "cek lagi" | Wajib |
| S-03c | Ubah catatan | Wajib |
| S-03d | Tambah catatan rutin | Wajib |
| S-03e | Kosong | Wajib |
| S-03f | Bulan lama | Wajib |
| S-04a | Member, masa coba | Wajib |
| S-04b | Member aktif, setelah membayar | Wajib |
| S-04c | Member habis | Wajib |
| S-04d | Menunggu Pi | Wajib |
| S-04e | Belum masuk | Wajib |
| S-04f | Tertunda | Wajib |
| S-04g | Pembayaran ditutup | Wajib |
| S-05a | Simulasi, kurs naik 5% | Penting |
| S-06a | Pengaturan | Wajib |
| S-06b | Hapus akun | Wajib |
| S-06c | Akun terhapus | Wajib |
| S-07a | Tiga anggota | Penting |
| S-07b | Grup baru | Penting |
| S-07c | Keluar dari grup | Penting |
| S-08a | Undangan | Penting |
| S-08b | Undangan tidak bisa dipakai | Penting |
| S-08c | Atur target setelah bergabung | Penting |
| S-09a | Kebijakan privasi | Wajib |
| G-01 | Minta masuk | Wajib |
| G-02 | Memuat | Wajib |
| G-03 | Gagal | Wajib |
| N-01 | Contoh notifikasi di HP | Penting |
| A-01 | Logo | Wajib |
| A-02 | Bingkai gambar pratinjau | Wajib |

## 12. Keputusan tentang tampilan

Diputuskan 28 Desember 2026 dan dicatat di [15-decisions-and-questions.md](15-decisions-and-questions.md).

| No | Hal | Keputusan |
|---|---|---|
| D-28 | Tab bawah | Dua: Rencana dan Catatan. Perjalanan bareng dibuka dari kartu kecil di S-02 |
| D-29 | Pengaturan | Ikon di kanan atas, di sebelah pilihan bahasa |
| D-30 | Berganti perjalanan | Kartu di S-02 digeser ke samping |
| D-31 | Setelah teman membayar | Mengisi targetnya dulu, lalu ke layar grup |
| D-32 | Kabar kurs | Notifikasi HP dan pita di S-02. Simulasi dibuka dari baris kurs |
| D-33 | Belanja hari ini lewat batas | Menulis batas besok |

Belum diputuskan: letak tautan kebijakan privasi untuk pengunjung yang belum masuk. Sementara ada di bawah S-01 dan S-08 ◇

## 13. Periksa sebelum desain dianggap selesai

- [ ] Semua gambar Wajib di bagian 11 ada
- [ ] Bagian 2 diperiksa satu per satu
- [ ] Tidak ada fitur dari referensi yang ikut masuk
- [ ] Semua teks minimal 16 piksel dan semua tombol minimal 44 piksel
- [ ] Setiap kotak bonus Pi memuat nilai, peringatan, jam harga, dan sumber
- [ ] Tidak ada rupiah di S-07 dan S-08
- [ ] Peringatan pembayaran ada di atas setiap tombol bayar
- [ ] S-01a ditunjukkan ke orang yang belum tahu aplikasinya. Ia bisa menyebut targetnya, dan tidak mengira uangnya disimpan di sini
