# 01. Produk

## Masalah

Orang yang ingin ke luar negeri biasanya menentukan target sekali, misalnya Rp10 juta untuk Osaka, lalu menabung ke angka itu. Dua hal membuat rencananya meleset:

1. **Kurs bergerak.** Biaya di Jepang tetap dalam yen, tetapi tabungannya rupiah. Target yang benar bulan ini belum tentu benar enam bulan lagi.
2. **Pengeluaran harian tidak terasa hubungannya dengan tanggal berangkat.** Orang tahu ia boros, tetapi tidak tahu bahwa itu berarti berangkat 12 hari lebih lambat.

## Solusi

Leewayfarer menjawab satu pertanyaan setiap hari: **"Berapa yang harus kusisihkan hari ini supaya tetap berangkat?"**

User memilih kota, tanggal, dan kesanggupan menabung per hari. Aplikasi menghitung targetnya, memperbaruinya mengikuti kurs, dan mengubah pengeluaran menjadi bahasa yang mudah: hari lebih cepat atau lebih lambat.

```text
Osaka, 5 Juni 2027
Target          Rp10.000.000   (kurs 27 Des)
Terkumpul       Rp 2.000.000   20%
Hari ini sisihkan Rp50.000  →  tercapai 160 hari lagi, pas tanggal berangkat

┌ Bonus dari Pi-mu ───────────────────────────┐
│ 500 Pi ≈ Rp525.000 (harga 27 Des, 15.00)    │
│ Kalau dipakai, 10 hari lebih cepat          │
│ Perkiraan. Harga Pi bisa naik atau turun.   │
└─────────────────────────────────────────────┘
```

## Untuk siapa

| | Siapa | Yang ia butuhkan |
|---|---|---|
| Utama | Pengguna Pi di Indonesia yang ingin ke luar negeri dalam 3 sampai 18 bulan dan menabung sedikit demi sedikit | Angka harian yang jelas dan jujur |
| Kedua | Kelompok teman atau keluarga yang ingin berangkat bersama | Tahu siapa yang siap, tanpa saling menanyakan isi tabungan |

Bukan untuk: orang yang butuh pencatatan keuangan lengkap, dan orang yang mencari tempat menyimpan uang.

## Peran Pi

| Peran | Cara kerja | Biaya |
|---|---|---|
| **Bonus dari Pi sendiri** | User mengetik jumlah Pi yang bisa ia pakai. Aplikasi menunjukkan berapa hari lebih cepat ia berangkat | Gratis |
| **Member 30 hari** | Membuka rencana yang menghitung ulang sendiri setiap hari | 10 Pi (angka awal), 7 hari pertama gratis |
| **Perjalanan bareng** | Teman membayar untuk bergabung ke satu perjalanan dan melihat kemajuan bersama | 1 Pi per teman, sekali |

Aturan yang tidak boleh dilanggar:

- Target penuh **selalu** dihitung dari rupiah. Kalau harga Pi jatuh ke nol, rencananya tetap aman.
- Bonus Pi selalu ditulis sebagai perkiraan, lengkap dengan jam harga diambil.
- Hanya Pi yang sudah bisa dipakai di dompet yang dihitung, bukan yang masih terkunci.

## Gratis dan member

| | Gratis | Member |
|---|---|---|
| Perjalanan | 1 | Tanpa batas |
| Target dari kurs | Ya. Kurs diperbarui dengan menekan tombol | Diperbarui sendiri setiap hari |
| Catat setoran tabungan | Ya | Ya |
| Catat pemasukan dan pengeluaran | Ya, tanpa batas | Ya, tanpa batas |
| Gaji, kos, dan cicilan rutin | Ya | Ya |
| Bonus dari Pi | Ya | Ya |
| Batas belanja harian | | Ya |
| Perkiraan mundurnya tanggal berangkat | | Ya |
| Kabar kalau kurs berubah besar | | Ya |
| Simulasi kurs ("kalau naik 5%") | | Ya |
| Ringkasan mingguan | | Kalau sempat |

**Riwayat tidak pernah dikunci.** Setelah masa member habis, semua catatan lama tetap bisa dibuka.

## Tidak akan dibuat

Daftar ini sengaja dibuat supaya inti produknya selesai:

- Menyimpan atau memindahkan uang maupun Pi milik user
- Sambungan ke bank atau e-wallet
- Utang piutang, kartu kredit, banyak dompet, dan ekspor data
- Pencatatan selama perjalanan berlangsung
- Saran investasi dan ramalan kurs
- Pemesanan tiket atau hotel, termasuk tautan ke situs lain
- Membayar user dalam bentuk apa pun
- Biaya 1 Pi per hari dan jual beli token saham
- AI untuk membaca catatan (versi pertama cukup dengan aturan sederhana)

## Aplikasi yang mirip

Dicek 27 Desember 2026, sebagian besar hanya dari video demonya.

| Aplikasi | Isinya | Bedanya dengan kita |
|---|---|---|
| PiSplit (Pi) | Membagi tagihan grup dan melunasinya dengan Pi | Mengurus uang yang sudah dibelanjakan |
| TripMesh Pi (Pi) | Menyusun jadwal perjalanan sesuai anggaran Pi | Tidak ada tabungan atau grup |
| Pi Finance (Pi) | Mengatur Pi di dompet, ada target dan paket Pro | Tidak ada perjalanan atau kurs. Pesaing terkuat untuk pencatatan |
| Money Lover (luar Pi) | Pencatatan keuangan lengkap | Di panduan target tabungannya kami tidak menemukan target yang mengikuti kurs |

**Pembeda kita:** target yang bergerak mengikuti kurs, dan pengeluaran yang diterjemahkan menjadi tanggal berangkat. Pencatatan hanya bahan untuk dua hal itu.

## Tanda berhasil

| Ukuran | Target sampai 6 Januari (angka awal) |
|---|---|
| Orang di luar tim yang membuat satu perjalanan | 10 |
| Dari mereka, yang membuka lagi di hari lain | 5 |
| Pembayaran Pi yang selesai dari ujung ke ujung | Minimal 1, termasuk Test Pi |
| Waktu dari membuka aplikasi sampai melihat target pertama | Di bawah 30 detik |

## Pemasukan

1.000 pembayaran sebesar 1 Pi kira-kira Rp1 juta dengan harga 27 Desember 2026. Jadi biaya Pi di sini berfungsi terutama sebagai tanda serius dan penyaring spam, belum sebagai sumber pemasukan besar. Satu kalimat di video sudah cukup.
