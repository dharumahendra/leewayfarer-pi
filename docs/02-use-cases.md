# 02. Use case

## Pelaku

| Pelaku | Keterangan |
|---|---|
| **Pengunjung** | Membuka aplikasi tanpa login, termasuk dari browser biasa lewat PiNet |
| **User** | Sudah login dengan akun Pi |
| **Member** | User dengan masa member atau masa coba yang masih berlaku |
| **Teman** | User yang diundang ke perjalanan bareng |
| **Tugas harian** | Program di server yang berjalan sekali sehari |
| **Pi Platform** | Login, pembayaran, dan notifikasi dari Pi |

## Daftar

| No | Use case | Pelaku | Prioritas |
|---|---|---|---|
| UC-01 | Melihat target tanpa login | Pengunjung | Wajib |
| UC-02 | Login dan menyimpan perjalanan | Pengunjung | Wajib |
| UC-03 | Mencatat setoran tabungan | User | Wajib |
| UC-04 | Mencatat pemasukan dan pengeluaran | User | Wajib |
| UC-05 | Melihat bonus dari Pi | Pengunjung, User | Wajib |
| UC-06 | Menjadi member | User | Wajib |
| UC-07 | Melihat rencana hari ini | Member | Wajib |
| UC-08 | Menerima kabar kurs | Member, Tugas harian | Penting |
| UC-09 | Mencoba simulasi kurs | Member | Penting |
| UC-10 | Membuat perjalanan bareng | User | Penting |
| UC-11 | Bergabung ke perjalanan bareng | Teman | Penting |
| UC-12 | Mengingatkan teman | User | Kalau sempat |
| UC-13 | Menghapus akun dan semua data | User | Wajib |

---

## UC-01. Melihat target tanpa login

**Tujuan:** pengunjung langsung merasakan manfaatnya dalam 30 detik.

1. Pengunjung membuka aplikasi. Layar pertama menampilkan contoh perjalanan yang bisa langsung diubah.
2. Ia memilih kota, tanggal berangkat, lama perjalanan, dan kesanggupan menabung per hari.
3. Aplikasi menampilkan target dalam rupiah, kurs yang dipakai beserta tanggalnya, dan perkiraan tanggal tercapai.

**Jalan lain**
- Kurs tidak bisa diambil: pakai kurs terakhir yang tersimpan dan tulis tanggalnya.
- Tanggal sudah lewat: tolak dengan pesan yang jelas.

**Aturan penting:** aplikasi tidak boleh memanggil login Pi di langkah ini, karena pengunjung dari browser biasa akan terblokir.

Kebutuhan: FR-PLN-01 sampai FR-PLN-06

## UC-02. Login dan menyimpan perjalanan

**Syarat awal:** aplikasi dibuka di Pi Browser.

1. Pengunjung menekan **Simpan perjalanan ini**.
2. Pi menampilkan permintaan izin. Pengunjung setuju.
3. Server memeriksa identitasnya ke Pi, lalu membuat akun.
4. Perjalanan dari UC-01 tersimpan. Masa coba member 7 hari dimulai.

**Jalan lain**
- Dibuka di browser biasa: tampilkan ajakan membuka di Pi Browser. Jangan tampilkan layar error.
- Izin ditolak: kembali ke UC-01 dengan isian tetap ada.
- Ada pembayaran yang belum selesai: selesaikan dulu di belakang layar (FR-PAY-04).

Kebutuhan: FR-ACC-01 sampai FR-ACC-03, FR-MEM-01

## UC-03. Mencatat setoran tabungan

1. User menekan **Aku sudah menabung**.
2. Kolom jumlah sudah terisi dengan angka hari ini, dan bisa diubah.
3. User menyimpan. Persentase dan perkiraan tanggal langsung berubah.

**Catatan:** uangnya tetap di rekening user sendiri. Aplikasi hanya mencatat pengakuannya.

Kebutuhan: FR-SAV-01 sampai FR-SAV-03

## UC-04. Mencatat pemasukan dan pengeluaran

1. User mengetik `kopi 20rb, makan 35rb` di satu kolom.
2. Aplikasi membuat dua catatan dan menebak kategorinya.
3. Tombol **Batalkan** muncul beberapa detik.
4. Kalau ia member, batas belanja hari ini ikut berubah.

**Jalan lain**
- Jumlah tidak terbaca: bagian itu tidak disimpan, dan user diminta memperbaikinya.
- Gaji, kos, dan cicilan diisi sekali sebagai catatan rutin.

Kebutuhan: FR-LOG-01 sampai FR-LOG-05

## UC-05. Melihat bonus dari Pi

1. User mengetik jumlah Pi yang bisa ia pakai.
2. Aplikasi menampilkan nilai rupiahnya, jam harga diambil, dan berapa hari lebih cepat.
3. Peringatan bahwa ini perkiraan selalu terlihat.

**Jalan lain:** harga Pi sudah lebih lama dari 48 jam. Kotak bonus disembunyikan dan alasannya ditulis.

Kebutuhan: FR-PIB-01 sampai FR-PIB-04

## UC-06. Menjadi member

**Syarat awal:** sudah login, dan dompet Pi-nya bisa membayar.

1. User membuka layar member dan melihat isi, harga, masa berlaku, dan catatan bahwa pembayaran tidak bisa dikembalikan.
2. User menekan **Bayar 10 Pi**. Layar pembayaran Pi terbuka.
3. Server memeriksa pesanan dan menyetujui.
4. User mengonfirmasi di dompetnya.
5. Server memastikan pembayaran selesai, lalu member aktif 30 hari.

**Jalan lain**
- Dibatalkan user: tidak ada yang berubah.
- Koneksi putus setelah membayar: saat login berikutnya pembayaran diselesaikan otomatis.
- Masih member: 30 hari ditambahkan ke tanggal habis yang lama.

Kebutuhan: FR-MEM-02, FR-MEM-09, FR-PAY-01 sampai FR-PAY-06

## UC-07. Melihat rencana hari ini

1. Member membuka aplikasi.
2. Layar menampilkan target terbaru, setoran hari ini, dan **batas belanja hari ini**.
3. Kalau pola belanjanya terlalu besar, muncul kalimat seperti "Dengan pola ini, kamu berangkat 12 hari lebih lambat".

**Jalan lain:** catatan kurang dari 7 hari. Perkiraan belum ditampilkan, diganti keterangan berapa hari lagi catatan dibutuhkan.

Kebutuhan: FR-MEM-03, FR-MEM-06, FR-MEM-07

## UC-08. Menerima kabar kurs

1. Tugas harian mengambil kurs terbaru.
2. Target setiap perjalanan milik member dihitung ulang.
3. Kalau target berubah 2% atau lebih sejak kabar terakhir, server mengirim notifikasi Pi, misalnya "Yen naik 3%. Targetmu bertambah Rp300 ribu."

**Jalan lain:** perubahan kecil tidak dikirim. User yang mematikan notifikasi tidak dikirimi apa pun.

Kebutuhan: FR-MEM-04, FR-NTF-01 sampai FR-NTF-03, FR-JOB-01 sampai FR-JOB-04

## UC-09. Mencoba simulasi kurs

1. Member menggeser angka dari turun 10% sampai naik 10%.
2. Target, setoran harian, dan tanggal tercapai berubah langsung.
3. Tulisan "Ini simulasi, bukan ramalan" selalu terlihat.

Kebutuhan: FR-MEM-05

## UC-10. Membuat perjalanan bareng

1. User membuka perjalanannya dan menekan **Ajak teman**.
2. Aplikasi membuat kode undangan dan membuka menu berbagi di HP.
3. Pesannya berisi kota, bulan berangkat, dan tautan PiNet.

Kebutuhan: FR-GRP-01, FR-GRP-02

## UC-11. Bergabung ke perjalanan bareng

1. Teman membuka tautan. Tanpa login ia melihat kota, bulan, dan jumlah anggota.
2. Ia login, lalu membayar 1 Pi.
3. Setelah pembayaran selesai, perjalanan dengan kota dan tanggal yang sama dibuat untuknya. Targetnya ia atur sendiri.
4. Semua anggota melihat persentase masing-masing. **Angka rupiah tidak pernah ditampilkan ke orang lain.**

**Jalan lain:** grup sudah berisi 10 orang, atau kode tidak berlaku. Tolak sebelum pembayaran dibuat.

Kebutuhan: FR-GRP-03 sampai FR-GRP-05, FR-GRP-07

## UC-12. Mengingatkan teman

1. User melihat teman yang tertinggal dari jadwal dan menekan **Ingatkan**.
2. Teman menerima notifikasi yang ramah, tanpa menyebut angka.
3. Tombol mati sampai besok untuk teman yang sama.

Kebutuhan: FR-GRP-06

## UC-13. Menghapus akun dan semua data

1. User menekan **Hapus akunku** dan mengonfirmasi.
2. Catatan, perjalanan, dan keanggotaan grupnya dihapus.
3. Data pembayaran tetap ada tanpa nama, untuk keperluan pembukuan.

Kebutuhan: FR-ACC-04
