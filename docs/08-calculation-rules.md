# 08. Aturan hitungan

Semua rumus ada di `src/core/`. Setiap contoh di bawah wajib menjadi tes otomatis.

Angka biaya di contoh hanya ilustrasi, bukan data kota yang sebenarnya.

## Satuan dan pembulatan

| Angka | Pembulatan |
|---|---|
| Target | Ke atas, kelipatan Rp1.000 |
| Setoran harian yang dibutuhkan | Ke atas, kelipatan Rp500 |
| Batas belanja hari ini | Ke bawah, kelipatan Rp1.000 |
| Nilai bonus Pi yang ditampilkan | Ke bawah, kelipatan Rp1.000 |
| Jumlah hari | Ke atas |
| Persentase | Ke bawah, tanpa desimal, maksimal 100 |

Pembulatan selalu ke arah yang lebih aman bagi user. "Hari ini" memakai tanggal Jakarta.

## 1. Target

```text
biaya_asing  = biaya_harian × lama_hari
dasar        = tiket + biaya_lain + (biaya_asing × kurs)
target       = dasar × (1 + cadangan)
```

Cadangan awal 5% (angka awal), bisa diubah user dari 0 sampai 20%. Gunanya menutup selisih antara kurs acuan dan harga beli uang asing di bank atau money changer.

**Contoh A (dipakai di semua contoh berikutnya)**

| Isian | Nilai |
|---|---|
| Biaya harian × lama | ¥8.000 × 5 hari = ¥40.000 |
| Kurs | 113,76 |
| Tiket | Rp4.500.000 |
| Biaya lain | Rp473.000 |
| Cadangan | 5% |

¥40.000 × 113,76 = Rp4.550.400. Ditambah Rp4.973.000 menjadi Rp9.523.400. Dikali 1,05 menjadi Rp9.999.570. **Target: Rp10.000.000.**

**Rincian.** Bagian-bagiannya selalu berjumlah tepat sama dengan target, jadi pembulatan masuk ke baris cadangan:

```text
biaya_di_sana = biaya_asing × kurs            (dibulatkan ke rupiah)
cadangan_rp   = target − biaya_di_sana − tiket − biaya_lain
```

Contoh A: Rp4.550.400 + Rp4.500.000 + Rp473.000 + cadangan Rp476.600 = Rp10.000.000.

## 2. Sisa, setoran harian, dan perkiraan tanggal

```text
terkumpul       = tabungan_awal + jumlah semua setoran
sisa            = maks(0, target − terkumpul)
hari_tersisa    = tanggal_berangkat − hari_ini
butuh_per_hari  = sisa ÷ hari_tersisa
hari_tercapai   = sisa ÷ kesanggupan_per_hari
selisih         = hari_tercapai − hari_tersisa      (positif = lebih lambat)
persen          = terkumpul ÷ target × 100
```

**Contoh A lanjutan:** hari ini 27 Desember 2026, berangkat 5 Juni 2027 (160 hari lagi), terkumpul Rp2.000.000, sanggup Rp50.000 per hari.

- Sisa Rp8.000.000, butuh **Rp50.000 per hari**, tercapai **160 hari** lagi, selisih 0, persen **20%**.

Keadaan khusus:

| Keadaan | Yang tampil |
|---|---|
| Kesanggupan 0 | Setoran yang dibutuhkan saja, tanpa perkiraan tanggal |
| Sisa 0 | "Targetmu tercapai." |
| Tanggal berangkat hari ini atau sudah lewat | Ajakan mengubah tanggal, tanpa pembagian dengan nol |

## 3. Kurs berubah

User gratis memakai kurs yang tersimpan di perjalanannya sampai ia menekan **Perbarui kurs**. Untuk member, tugas harian mengganti kurs itu setiap hari sampai tanggal berangkat.

**Simulasi, kurs naik 5% dari contoh A:** kurs 119,448. Target Rp9.750.920 × 1,05 = Rp10.238.466, dibulatkan **Rp10.239.000** (naik Rp239.000). Setoran harian menjadi **Rp51.500**.

**Kabar kurs** dikirim kalau dua syarat ini terpenuhi (angka awal):

1. Target berubah 2% atau lebih dibanding target saat kabar terakhir.
2. Kabar terakhir sudah lebih dari tiga hari.

Setelah dikirim, target hari itu menjadi pembanding baru. Perubahan karena user mengedit perjalanan atau menekan **Perbarui kurs** tidak dihitung sebagai kabar kurs: pembandingnya dikosongkan, lalu diisi tugas harian berikutnya dengan target sebelum kurs diganti.

## 4. Bonus dari Pi

```text
nilai_bonus     = jumlah_pi × harga_pi
hari_dgn_bonus  = maks(0, sisa − nilai_bonus) ÷ kesanggupan_per_hari
hari_dihemat    = hari_tercapai − hari_dgn_bonus
```

**Contoh A lanjutan:** 500 Pi × Rp1.050,04 = Rp525.020, ditampilkan Rp525.000. Sisa Rp7.474.980 ÷ Rp50.000 = 150 hari. **10 hari lebih cepat.**

Aturan:

- Bonus **tidak pernah** mengurangi target, setoran harian, atau persentase di layar mana pun.
- Teks wajib: "Perkiraan. Harga Pi bisa naik atau turun."
- Harga lebih lama dari 48 jam: bonus disembunyikan.

## 5. Batas belanja hari ini (member)

```text
pemasukan      = pemasukan rutin + pemasukan lain bulan ini
rutin          = pengeluaran rutin bulan ini
disisihkan     = butuh_per_hari × jumlah_hari_bulan_ini
sudah_dipakai  = pengeluaran tidak rutin dari tanggal 1 sampai kemarin
sisa_belanja   = pemasukan − rutin − disisihkan − sudah_dipakai
batas_hari_ini = maks(0, sisa_belanja) ÷ sisa_hari_termasuk_hari_ini
masih_boleh    = batas_hari_ini − pengeluaran hari ini
```

**Contoh B:** pemasukan Rp6.500.000, rutin Rp2.500.000, setoran Rp50.000, bulan 30 hari, hari ini tanggal 11, sudah dipakai Rp900.000.

- 6.500.000 − 2.500.000 − 1.500.000 − 900.000 = Rp1.600.000, dibagi 20 hari = **Rp80.000**.

Keadaan khusus:

- Belum ada pemasukan rutin: minta user mengisinya dulu. Jangan tampilkan angka tebakan.
- `sisa_belanja` negatif: tampilkan "Belanja bulan ini sudah lewat Rp… dari rencana", lalu perkiraan dari bagian 6.
- Member dengan beberapa perjalanan: `butuh_per_hari` dijumlahkan dari semua perjalanan yang aktif.
- Angka yang lewat itu termasuk belanja hari ini.
- `masih_boleh` nol atau negatif, dan hari ini sudah ada belanja: tampilkan batas besok (D-33), "Batas hari ini sudah terpakai. Besok kamu boleh belanja Rp…".

```text
sisa_setelah_hari_ini = sisa_belanja − pengeluaran hari ini
batas_besok           = sisa_setelah_hari_ini ÷ (sisa_hari_termasuk_hari_ini − 1)
```

Pembulatannya sama dengan batas hari ini. Kalau `sisa_setelah_hari_ini` negatif, yang tampil "Belanja bulan ini sudah lewat Rp… dari rencana". Di hari terakhir bulan tidak ada angka: "Batas hari ini sudah terpakai. Besok mulai hitungan bulan baru."

**Contoh B lanjutan:** hari ini belanja Rp100.000. (1.600.000 − 100.000) ÷ 19 hari = Rp78.947, dibulatkan **Rp78.000**.

## 6. Perkiraan maju atau mundur (member)

```text
belanja_rata   = pengeluaran tidak rutin 14 hari terakhir ÷ jumlah hari yang tercakup
bisa_ditabung  = (pemasukan − rutin) ÷ jumlah_hari_bulan_ini − belanja_rata
hari_perkiraan = sisa ÷ bisa_ditabung
selisih        = hari_perkiraan − hari_tersisa
```

**Contoh C:** angka contoh A dan B, belanja rata-rata Rp86.700 per hari.

- 4.000.000 ÷ 30 − 86.700 = Rp46.633 per hari. Rp8.000.000 ÷ Rp46.633 = 172 hari. **12 hari lebih lambat.**

Aturan:

- Hanya muncul kalau dalam 14 hari terakhir ada catatan di minimal 7 hari berbeda.
- "14 hari terakhir" termasuk hari ini.
- "Jumlah hari yang tercakup" dihitung dari catatan pertama di dalam 14 hari itu sampai hari ini. Hari sebelum user mulai mencatat tidak ikut membagi, supaya rata-ratanya tidak terlihat terlalu kecil.
- Hari tanpa catatan di dalam rentang itu dihitung sebagai belanja nol, dan layar menulis "berdasarkan N hari yang kamu catat".
- `bisa_ditabung` nol atau negatif: "Dengan pola ini, tabungannya belum bertambah." Tanpa angka hari.
- Dengan beberapa perjalanan, hanya perjalanan dengan tanggal terdekat yang diperkirakan.

## 7. Perjalanan bareng

```text
seharusnya = persen_saat_gabung + (100 − persen_saat_gabung) × hari_berjalan ÷ total_hari
tertinggal = persen < seharusnya − 10
```

`hari_berjalan` dihitung sejak bergabung, `total_hari` dari bergabung sampai berangkat. Kemajuan grup adalah rata-rata persentase anggotanya.

## 8. Masa member

```text
aktif         = hari ini masih dalam masa coba, atau member_until belum lewat
perpanjangan  = maks(sekarang, member_until) + 30 hari
```

Membayar saat masa coba masih berjalan: 30 hari dihitung dari akhir masa coba, supaya user tidak rugi.

User yang tidak aktif boleh punya 1 perjalanan. User yang aktif, termasuk di masa coba, boleh punya lebih dari satu.

## 9. Membaca catatan cepat

Bagian dipisah oleh koma yang diikuti spasi, titik koma, baris baru, atau kata "dan" / "and". Koma dan titik koma Arab dan Mandarin (`،` `؛` `，` `、` `；`) juga memisahkan, dengan atau tanpa spasi.

Angka dari papan ketik Arab, Urdu, Hindi, Bengali, dan Mandarin dibaca sebagai 0 sampai 9. Ini berlaku untuk semua kolom jumlah.

| Ditulis | Dibaca |
|---|---|
| `20rb`, `20 ribu`, `20k` | 20.000 |
| `1,5jt`, `1.5 juta` | 1.500.000 |
| `35.000`, `35000` | 35.000 |
| `gaji 5jt`, `+5jt` | Pemasukan 5.000.000 |
| `kopi 20` | 20.000, ditandai "cek lagi" |
| `kopi` | Tidak disimpan, minta jumlahnya |

- Angka di bawah 1.000 tanpa akhiran dianggap ribuan dan diberi tanda.
- Pemasukan dikenali dari tanda `+` di depan, atau dari kata seperti gaji, bonus, salary, dan income.
- Kategori ditebak dari daftar kata dalam 10 bahasa di `src/core/quick-entry-words.ts`: Makan, Transportasi, Belanja, Tagihan, Hiburan, Kesehatan. Tidak dikenali menjadi Lainnya.
- Urutan mencari: bahasa yang dipakai user, lalu Inggris, lalu bahasa lain. HP dengan bahasa di luar 10 itu memakai Inggris.
- Kata "dan" dari bahasa yang dipakai user juga memisahkan, misalnya `y` di Spanyol.
- Jumlah maksimal per catatan Rp1.000.000.000.
- Kalau ada beberapa angka (`2 kopi 20rb`), dipilih yang punya akhiran, lalu yang terbesar.

**Tes:** `kopi 20rb, makan 35rb` → Makan 20.000 dan Makan 35.000. `bensin 50k dan parkir 5000` → Transportasi 50.000 dan Transportasi 5.000. `gaji 1,5jt` → pemasukan 1.500.000.

## 10. Biaya harian kota

Isi `data/cities.json` dihitung dari statistik resmi tentang belanja turis asing, bukan ditebak. Semua angka per orang per hari dalam mata uang setempat, sudah termasuk menginap, tanpa tiket pesawat.

```text
sedang = seluruh belanja di tempat tujuan ÷ lama tinggal
hemat  = (menginap + makan + transportasi lokal) ÷ lama tinggal
```

Hasilnya dibulatkan ke atas: kelipatan ¥100, NT$10, HK$10, S$1, A$1. `hemat` kosong (`null`) kalau sumbernya tidak memisahkan jenis belanja. Tesnya di `tests/data/cities.test.ts`.

| Kota | Angka sumber | Sedang | Hemat |
|---|---|---|---|
| Tokyo | Turis liburan, Juli–September 2026: ¥157.824 per kunjungan, 5,132 malam. Menginap ¥57.453, makan ¥33.474, transportasi ¥4.688 | ¥30.800 | ¥18.700 |
| Osaka | Sama: ¥89.293 per kunjungan, 3,462 malam. Menginap ¥26.863, makan ¥21.674, transportasi ¥1.922 | ¥25.800 | ¥14.600 |
| Singapura | 2025, juta S$: menginap 5.414, makan 4.912, belanja 5.208. Hari kunjungan 58.879.994 | S$264 | S$176 |
| Hong Kong | 2025, pengunjung yang menginap: HK$5.503 per orang, 3,1 malam | HK$1.780 | – |
| Taipei | 2025, turis liburan di seluruh Taiwan: US$190,20 per hari. Menginap 79,41, makan 41,60, transportasi 18,34. Kurs laporan NT$31,166 | NT$5.930 | NT$4.350 |
| Sydney | Oktober 2025–September 2026, semua tujuan: A$13.536,9 juta, 86,618 juta malam | A$157 | – |

Catatan:

- Untuk Jepang, belanja per jenis = persentase pembeli × rata-rata belanja pembeli. Jumlah semua jenis sama dengan totalnya, jadi cara ini cocok.
- **Singapura berbeda.** Transportasi lokal tidak dipisahkan di sumbernya, dan hiburan digabung dengan kasino. Keduanya tidak dihitung, jadi `sedang` hanya menginap, makan, dan belanja, dan `hemat` hanya menginap dan makan.
- Angka Jepang per malam di satu kuartal dan masih "sementara kedua". Perbarui kalau angka tahunannya terbit.
- Ini rata-rata turis sungguhan, jadi bisa lebih tinggi dari gaya backpacker. User selalu bisa mengubahnya (FR-PLN-04).

## 11. Total sebulan

```text
masuk  = pemasukan yang dicatat di bulan itu + pemasukan rutin yang berlaku di bulan itu
keluar = pengeluaran yang dicatat di bulan itu + pengeluaran rutin yang berlaku di bulan itu
```

- Catatan rutin dihitung penuh sejak bulan ditambahkan.
- Mengubah atau menghapus catatan rutin berlaku mulai bulan ini. Total bulan sebelumnya tidak berubah.

**Tes:** pemasukan rutin Rp6.500.000, pengeluaran rutin Rp2.500.000, dan catatan Rp900.000 → masuk Rp6.500.000, keluar Rp3.400.000.
