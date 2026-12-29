# 10. Layar

Rancangan isi dan perilaku, bukan desain akhir. Semua layar dirancang untuk lebar 360 piksel dulu.

## Navigasi

Dua tab di bawah: **Rencana** dan **Catatan** (D-28). **Rencana** membuka perjalanan yang terakhir dilihat. Perjalanan bareng dibuka dari kartu kecil di S-02. Pengaturan dibuka dari ikon di pojok kanan atas (D-29).

| No | Layar | Tanpa login | Alamat |
|---|---|---|---|
| S-01 | Hitung target | Ya | `/` |
| S-02 | Rencana hari ini | Tidak | `/trip/:id` |
| S-03 | Catatan | Tidak | `/entries` |
| S-04 | Member | Isi dan harganya bisa dilihat | `/member` |
| S-05 | Simulasi kurs | Tidak | `/trip/:id/simulate` |
| S-06 | Pengaturan | Tidak | `/settings` |
| S-07 | Perjalanan bareng | Tidak | `/group/:id` |
| S-08 | Pratinjau undangan | Ya | `/join/:code` |
| S-09 | Kebijakan privasi | Ya | `/privacy` |

## S-01. Hitung target

Layar paling penting. Juri dan pengunjung PiNet melihat ini dulu.

```text
┌──────────────────────────────┐
│ Leewayfarer     [ Bahasa ▾ ] │
│                              │
│ Mau berangkat ke mana?       │
│ [ Osaka            ▾ ]       │
│ [ 5 Juni 2027 ]  [ 5 hari ]  │
│ Sanggup nabung per hari      │
│ [ Rp50.000 ]                 │
│ Sudah terkumpul              │
│ [ Rp2.000.000 ]              │
│ ──────────────────────────── │
│ Targetmu       Rp10.000.000  │
│ ¥1 = Rp113,76 · 27 Des       │
│ Lihat rinciannya ›           │
│                              │
│ Tercapai 160 hari lagi,      │
│ pas tanggal berangkat.       │
│                              │
│ Punya Pi? Lihat bonusnya ›   │
│                              │
│ [ Simpan perjalanan ini ]    │
└──────────────────────────────┘
```

- Sudah terisi contoh, jadi angka langsung terlihat tanpa mengetik.
- **Harga tiket tidak ada di formulir utama** (D-27). Isiannya ada di rincian dan boleh dikosongkan. Selama kosong, target ditulis "belum termasuk tiket".
- Bonus Pi dibuka dari "Punya Pi? Lihat bonusnya". Harga Pi baru diambil saat dibuka. Kotaknya selalu memuat nilai, peringatan, jam harga, dan sumbernya.
- Pilihan gaya (hemat atau sedang) ada di samping kota.
- Garis haluan: laut dari hari ini sampai tanggal berangkat, lalu daratan. Titiknya adalah hari tabungan tercapai, jadi titik di daratan berarti terlambat. Kalimat di bawahnya selalu mengatakan hal yang sama.
- Bahasa awal mengikuti bahasa HP kalau ada di 10 bahasa kita, selain itu Inggris. Arab dan Urdu ditulis dari kanan ke kiri, tetapi garis haluan tetap dari kiri ke kanan.
- Angka berubah saat isian berubah. Tidak ada tombol "Hitung".
- Rincian: biaya di sana, kurs, tiket, biaya lain, cadangan. Semua bisa diubah, dan setiap angka punya sumber atau tulisan "Isianmu". Mengganti kota atau gaya mengembalikan biaya harian ke angka kita.
- Tombol simpan memicu login, lalu langsung menyimpan isian di layar. Di browser biasa, login tidak dipanggil dan muncul ajakan membuka Pi Browser. Setelah tersimpan, user pindah ke S-02.
- `Buka perjalananku` di bawah tombol simpan untuk user lama. Kalau perjalanannya lebih dari satu, muncul daftar untuk dipilih.

## S-02. Rencana hari ini

```text
┌──────────────────────────────┐
│ Osaka · 160 hari lagi        │
│ ████░░░░░░░░░░░░░░  20%      │
│ Rp2.000.000 dari Rp10.000.000│
│                              │
│ Hari ini sisihkan            │
│ Rp50.000                     │
│ [ Aku sudah menabung ]       │
│                              │
│ Hari ini masih boleh belanja │
│ Rp80.000            (member) │
│ Dengan pola ini, berangkat   │
│ 12 hari lebih lambat.        │
│                              │
│ ┌ Bonus dari Pi-mu ────────┐ │
│ │ 500 Pi ≈ Rp525.000       │ │
│ │ 10 hari lebih cepat      │ │
│ │ Perkiraan. Harga Pi bisa │ │
│ │ naik atau turun.         │ │
│ └──────────────────────────┘ │
│ + Catat pengeluaran          │
└──────────────────────────────┘
```

| Keadaan | Tampilan |
|---|---|
| Gratis | Bagian batas belanja diganti satu kalimat penjelasan dan tautan ke S-04. Tidak dibuat buram atau menggoda |
| Kurs | Tanggal kurs dan tombol "Perbarui kurs" selalu ada. Simulasi (S-05) dibuka dari sini |
| Kurs berubah besar, member | Pita di atas layar yang bisa ditutup, selain notifikasi HP (D-32) |
| Lebih dari satu perjalanan | Setiap perjalanan menjadi kartu yang digeser ke samping (D-30). Batas belanja tidak ikut berganti, karena dihitung dari semua perjalanan |
| Perjalanan bareng | Kartu kecil di bagian bawah: "Ajak teman", atau jumlah orang dan rata-ratanya kalau sudah punya grup (D-28) |
| Belanja hari ini lewat batas | "Batas hari ini sudah terpakai. Besok kamu boleh belanja Rp75.000." (D-33) |
| Belum ada pemasukan rutin | "Isi gajimu dulu supaya batas belanja bisa dihitung" |
| Catatan kurang dari 7 hari | "Catat 4 hari lagi untuk melihat perkiraan" |
| Target tercapai | Ucapan singkat dan tautan membuat perjalanan baru |
| **Ubah perjalanan** | Formulir S-01 yang sudah terisi. Menyimpan juga memakai kurs terbaru, dan setoran tidak berubah. Hapus ditanya dulu di layar, tanpa dialog browser |
| Tanggal berangkat hari ini atau sudah lewat | "Tanggal berangkatmu sudah tiba atau lewat." |
| Sudah menabung hari ini | Jumlah yang dicatat hari ini ditulis di bawah angka hari ini |
| Alamat dibuka langsung, atau sesi hilang | Tombol masuk dengan Pi, lalu perjalanannya terbuka |

Perkiraan di batas belanja selalu menyebut kotanya, karena dihitung untuk perjalanan terdekat, yang belum tentu perjalanan di layar. Setoran ditampilkan sebagai daftar, dengan tabungan awal di baris terakhir.

## S-03. Catatan

```text
┌──────────────────────────────┐
│ [ kopi 20rb, makan 35rb   ↵ ]│
│ ✓ 2 catatan tersimpan        │
│                   Batalkan   │
│ ‹ Januari 2027 ›             │
│ Masuk    Rp6.500.000         │
│ Keluar   Rp3.400.000         │
│ ──────────────────────────── │
│ Hari ini                     │
│  Makan   kopi      Rp20.000  │
│  Makan   makan     Rp35.000  │
│ Rutin                        │
│  Tagihan kos    Rp1.500.000  │
│ + Tambah catatan rutin       │
└──────────────────────────────┘
```

- Kolom isian langsung aktif saat layar dibuka.
- Batalkan tetap ada sampai catatan berikutnya ditulis. Yang tidak terbaca tetap di kolom isian, beserta alasannya. Jumlah yang ditebak ribuan diberi tanda "cek lagi".
- Panah kanan mati di bulan ini. Di bulan lama, catatan rutin hanya bisa dilihat.
- Catatan baru selalu untuk hari ini, jadi menulisnya dari bulan lama membuka bulan ini.
- Bulan lama selalu bisa dibuka, member atau bukan.

## S-04. Member

- Isi member memakai kata sehari-hari, dan **hanya yang sudah bisa dipakai**. Sekarang tiga baris: batas belanja dengan perkiraannya, kurs yang diperbarui sendiri, dan lebih dari satu perjalanan. Barisnya bertambah bersama T-53 dan T-54. Di bawahnya tertulis apa yang tetap gratis.
- Dibuka dari S-02, dan dari S-01 saat batas gratis tercapai. Isi dan harga terlihat tanpa login. Tombol bayar muncul setelah login, supaya member yang masih aktif melihat statusnya dulu.
- Di Staging tertulis bahwa pembayarannya memakai Test Pi yang tidak bernilai.
- Harga, lama 30 hari, dan tanggal habis kalau membayar sekarang.
- **Wajib tertulis di atas tombol:** "Pembayaran Pi tidak bisa dikembalikan. Tidak diperpanjang otomatis."
- Riwayat pembayaran di bagian bawah.

| Keadaan | Tampilan |
|---|---|
| Masa coba | "Gratis sampai 3 Januari" |
| Menunggu konfirmasi | "Menunggu Pi. Jangan tutup layar ini." |
| Sudah dibayar, server belum selesai | "Pembayaranmu sedang diselesaikan." |
| Tertunda, atau Pi belum bisa ditanya | "Pembayaranmu sedang diperiksa. Jangan membayar lagi dulu." Tombol bayar diganti **Periksa lagi** |
| Masa member habis | Tanggal berakhirnya, dan bahwa semua data tetap ada. Perjalanan selain yang tertua hanya bisa dilihat |
| Dibatalkan | Kembali seperti semula, tanpa pesan menakutkan |
| Dompet belum siap | Pembayaran ditutup sementara dengan penjelasan |

## S-05. Simulasi kurs

Satu penggeser dari −10% sampai +10%. Di bawahnya target, setoran harian, dan tanggal tercapai, masing-masing dengan selisihnya. Tulisan tetap: "Ini simulasi, bukan ramalan."

## S-06. Pengaturan

Bahasa, notifikasi, catatan rutin, kebijakan privasi, sumber data, dan **Hapus akunku**. Penghapusan meminta user mengetik kata HAPUS dalam bahasanya sendiri, bukan memakai dialog bawaan browser.

- Dibuka dari ikon di pojok kanan atas (D-29). Kode masih memakai tautan **Pengaturan** di bawah S-01 dan S-02.
- Bahasa sudah ada di atas setiap layar, dan catatan rutin ada di S-03. Notifikasi menyusul di T-53, kebijakan privasi di T-73.
- Layar menulis apa yang dihapus, bahwa sisa masa member hilang, dan bahwa penanda masa coba (D-24) serta catatan pembayaran tanpa nama tetap disimpan.

## S-07. Perjalanan bareng

```text
┌──────────────────────────────┐
│ Osaka bareng · Juni 2027     │
│ Rata-rata 34%                │
│                              │
│ kamu    ████████░░░░   45%   │
│ rani    ██████░░░░░░   38%   │
│ budi    ███░░░░░░░░░   19%   │
│         sedikit tertinggal   │
│                  [ Ingatkan ]│
│                              │
│ [ Ajak teman ]               │
└──────────────────────────────┘
```

- Dibuka dari kartu kecil di S-02.
- Hanya persen. Keterangan "Teman tidak melihat jumlah uangmu" selalu ada.
- Diurutkan dari diri sendiri, lalu nama. **Bukan peringkat.**

## S-08. Pratinjau undangan

Kota, bulan, jumlah anggota, dan apa yang didapat. Biaya 1 Pi ditulis sebelum tombol. Keadaan lain: grup penuh, kode salah, sudah menjadi anggota.

Setelah membayar, teman mengisi targetnya dulu di formulir S-01 dengan kota dan tanggal dari undangan, lalu masuk ke S-07 (D-31).

## Gaya

| Hal | Arahan |
|---|---|
| Kesan | Tenang dan jujur, seperti papan jadwal keberangkatan. Bukan aplikasi kripto |
| Warna | Jangan ungu dan kuning khas Pi. Pilihannya diputuskan di T-74 |
| Angka | Angka utama paling besar di layar, lebar digit tetap |
| Kalimat | Pendek, pakai "kamu", tanpa menyalahkan |
| Gerak | Hanya saat angka berubah. Hormati pengaturan kurangi gerakan |
