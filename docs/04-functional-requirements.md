# 04. Kebutuhan fungsional

Prioritas: **Wajib** (tidak ada berarti tidak submit), **Penting** (dikerjakan setelah semua yang wajib), **Kalau sempat**.

## A. Rencana perjalanan (PLN)

| ID | Kebutuhan | Prioritas | Lulus kalau |
|---|---|---|---|
| FR-PLN-01 | Pengunjung memilih kota, tanggal berangkat, lama perjalanan, dan kesanggupan menabung per hari, tanpa login | Wajib | Bisa diisi dari Chrome biasa dan tidak ada permintaan login |
| FR-PLN-02 | Aplikasi menghitung target rupiah dari biaya harian, tiket, biaya lain, kurs, dan cadangan | Wajib | Hasilnya sama dengan contoh di file 08 |
| FR-PLN-03 | Rincian target, sumber angka, dan tanggal kurs bisa dilihat | Wajib | Setiap angka punya sumber atau tulisan "isianmu" |
| FR-PLN-04 | Setiap angka biaya bisa diubah user | Wajib | Mengubah tiket langsung mengubah target |
| FR-PLN-05 | User gratis memperbarui kurs dengan menekan tombol | Wajib | Tanggal kurs dan target berubah setelah ditekan |
| FR-PLN-06 | Aplikasi menampilkan setoran harian yang dibutuhkan dan perkiraan tanggal tercapai | Wajib | Terlihat selisih harinya dengan tanggal berangkat |
| FR-PLN-07 | Pilihan "Kota lain" dengan mata uang dan biaya yang diisi sendiri | Penting | Kota di luar daftar bisa disimpan |
| FR-PLN-08 | Perjalanan yang tersimpan bisa diubah dan dihapus | Wajib | Setoran tetap ada setelah perjalanan diubah. Penghapusan ditanya dulu |

## B. Akun (ACC)

| ID | Kebutuhan | Prioritas | Lulus kalau |
|---|---|---|---|
| FR-ACC-01 | Login dengan akun Pi, hanya setelah user menekan tombol | Wajib | Membuka halaman saja tidak pernah memunculkan login |
| FR-ACC-02 | Server memeriksa identitas ke Pi sebelum membuat sesi | Wajib | Token palsu ditolak dengan kode 401 |
| FR-ACC-03 | Isian sebelum login ikut tersimpan setelah login | Wajib | User tidak perlu mengisi ulang |
| FR-ACC-04 | User bisa menghapus akun dan datanya | Wajib | Setelah dihapus, tidak ada catatan keuangan yang tersisa di database |
| FR-ACC-05 | Sepuluh bahasa bisa dipilih: Indonesia, Inggris, Mandarin, Hindi, Spanyol, Arab, Prancis, Bengali, Portugis, Urdu | Wajib | Semua layar tersedia dalam semua bahasa itu |

## C. Setoran tabungan (SAV)

| ID | Kebutuhan | Prioritas | Lulus kalau |
|---|---|---|---|
| FR-SAV-01 | User mencatat setoran, dengan jumlah awal sesuai angka hari ini | Wajib | Dua ketukan dari layar utama |
| FR-SAV-02 | Persentase dan perkiraan tanggal berubah setelah setoran | Wajib | Berubah tanpa memuat ulang halaman |
| FR-SAV-03 | Setoran bisa diubah dan dihapus | Wajib | Total ikut berubah |

## D. Catatan harian (LOG)

| ID | Kebutuhan | Prioritas | Lulus kalau |
|---|---|---|---|
| FR-LOG-01 | Mencatat beberapa transaksi dalam satu kalimat | Wajib | `kopi 20rb, makan 35rb` menjadi dua catatan yang benar |
| FR-LOG-02 | Catatan bisa dibatalkan, diubah, dan dihapus | Wajib | Tombol Batalkan muncul minimal 5 detik |
| FR-LOG-03 | Pemasukan dan pengeluaran rutin diisi sekali | Wajib | Gaji dan kos masuk hitungan setiap bulan tanpa dicatat lagi |
| FR-LOG-04 | Daftar catatan per bulan dengan total | Wajib | Bulan lalu bisa dibuka |
| FR-LOG-05 | Riwayat tidak pernah dikunci | Wajib | User yang masa membernya habis tetap bisa membuka semua bulan |

## E. Bonus dari Pi (PIB)

| ID | Kebutuhan | Prioritas | Lulus kalau |
|---|---|---|---|
| FR-PIB-01 | User mengisi jumlah Pi yang bisa ia pakai | Wajib | Ada keterangan bahwa Pi terkunci tidak dihitung |
| FR-PIB-02 | Aplikasi menampilkan nilai rupiah dan hari yang dihemat | Wajib | Sama dengan contoh di file 08 |
| FR-PIB-03 | Jam harga dan peringatan perkiraan selalu terlihat | Wajib | Tidak ada tampilan bonus tanpa keduanya |
| FR-PIB-04 | Bonus disembunyikan kalau harga lebih lama dari 48 jam | Penting | Alasannya ditulis |

## F. Member (MEM)

| ID | Kebutuhan | Prioritas | Lulus kalau |
|---|---|---|---|
| FR-MEM-01 | Masa coba 7 hari dimulai saat perjalanan pertama disimpan, sekali per akun | Wajib | Menghapus perjalanan atau akun, lalu mulai lagi, tidak mengulang masa coba |
| FR-MEM-02 | Membayar Pi untuk 30 hari member | Wajib | Aktif hanya setelah FR-PAY-03 berhasil |
| FR-MEM-03 | Target dihitung ulang sendiri setiap hari | Wajib | Besoknya tanggal kurs berubah tanpa tindakan user |
| FR-MEM-04 | Kabar kalau target berubah 2% atau lebih karena kurs | Penting | Maksimal satu kabar kurs per tiga hari |
| FR-MEM-05 | Simulasi kurs dari turun 10% sampai naik 10% | Penting | Tulisan "bukan ramalan" terlihat |
| FR-MEM-06 | Batas belanja hari ini | Wajib | Sama dengan contoh di file 08 |
| FR-MEM-07 | Perkiraan hari lebih cepat atau lambat dari pola belanja | Wajib | Hanya muncul kalau ada catatan minimal 7 hari |
| FR-MEM-08 | Lebih dari satu perjalanan | Penting | User gratis diarahkan ke layar member |
| FR-MEM-09 | Setelah masa member habis, data tetap ada | Wajib | Perjalanan kedua dan seterusnya hanya bisa dilihat |
| FR-MEM-10 | Ringkasan mingguan: kategori yang paling memperlambat | Kalau sempat | Terkirim Minggu malam |

## G. Perjalanan bareng (GRP)

| ID | Kebutuhan | Prioritas | Lulus kalau |
|---|---|---|---|
| FR-GRP-01 | User mengubah perjalanannya menjadi perjalanan bareng | Penting | Kode undangan dibuat. Pembuatnya tidak membayar |
| FR-GRP-02 | Undangan dibagikan lewat menu berbagi HP | Penting | Pesan berisi tautan yang benar |
| FR-GRP-03 | Pratinjau undangan tanpa login | Penting | Hanya kota, bulan, dan jumlah anggota. Tidak ada nama |
| FR-GRP-04 | Teman bergabung setelah membayar 1 Pi | Penting | Grup penuh ditolak sebelum pembayaran dibuat |
| FR-GRP-05 | Anggota melihat persentase semua anggota | Penting | Respons server tidak memuat angka rupiah milik orang lain |
| FR-GRP-06 | Mengingatkan teman yang tertinggal | Kalau sempat | Maksimal satu kali per hari per teman |
| FR-GRP-07 | Keluar dari grup | Penting | Persentasenya hilang dari layar anggota lain |

Perjalanan yang didapat dari grup berbayar tidak dihitung ke batas satu perjalanan gratis.

## H. Pembayaran (PAY)

| ID | Kebutuhan | Prioritas | Lulus kalau |
|---|---|---|---|
| FR-PAY-01 | Pesanan dibuat di server sebelum pembayaran dimulai | Wajib | Harga datang dari server |
| FR-PAY-02 | Server menyetujui hanya kalau jumlah, user, dan pesanan cocok | Wajib | Jumlah yang diubah dari layar ditolak |
| FR-PAY-03 | Fitur terbuka hanya setelah Pi menyatakan selesai | Wajib | Menutup layar di tengah jalan tidak membuka fitur |
| FR-PAY-04 | Pembayaran yang tertunda diselesaikan saat login berikutnya | Wajib | User mendapat haknya tanpa membayar dua kali |
| FR-PAY-05 | Panggilan berulang tidak memberi hak dua kali | Wajib | Dua panggilan selesai menghasilkan satu kali 30 hari |
| FR-PAY-06 | Riwayat pembayaran bisa dilihat user | Penting | Tanggal, jumlah, dan isi pesanan |

## I. Notifikasi (NTF)

| ID | Kebutuhan | Prioritas | Lulus kalau |
|---|---|---|---|
| FR-NTF-01 | Izin notifikasi diminta hanya saat user menyalakannya | Penting | Login biasa tidak meminta izin ini |
| FR-NTF-02 | Pengingat harian pukul 20.00 WIB bagi yang belum mencatat hari itu | Penting | Tidak dikirim kalau sudah ada catatan atau setoran |
| FR-NTF-03 | Maksimal satu notifikasi otomatis per hari per user | Penting | Kabar kurs menggantikan pengingat di hari yang sama |

## J. Tugas harian (JOB)

| ID | Kebutuhan | Prioritas | Lulus kalau |
|---|---|---|---|
| FR-JOB-01 | Mengambil dan menyimpan kurs setiap hari | Wajib | Ada satu baris per mata uang per tanggal |
| FR-JOB-02 | Mengambil dan menyimpan harga Pi | Wajib | Waktu pengambilan tersimpan |
| FR-JOB-03 | Menghitung ulang perjalanan milik member | Wajib | Nilai lama tersimpan untuk perbandingan |
| FR-JOB-04 | Aman dijalankan dua kali di hari yang sama | Wajib | Tidak ada notifikasi ganda |
