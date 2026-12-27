# 11. Pengujian dan keamanan

## Lapisan pengujian

| Lapisan | Apa | Kapan |
|---|---|---|
| Hitungan | Semua contoh dan keadaan khusus di file 08 | Setiap kode didorong |
| Rute API | Hak akses, isian salah, pembayaran berulang. Pi diganti tiruan | Setiap kode didorong |
| Satu alur penuh | Hitung → simpan → setoran → bayar → member, dengan Pi tiruan (Playwright) | Setiap kode didorong ke `main` |
| Sandbox | Login dan bayar dengan Test Pi sungguhan | Setiap perubahan login atau pembayaran |
| HP sungguhan | Android dan iPhone di Pi Browser | Hari 1, 3 Januari, dan sebelum submit |

Data tiruan hanya boleh ada di folder tes, tidak pernah di produk.

## Tes pembayaran yang wajib ada

| # | Keadaan | Hasil yang benar |
|---|---|---|
| 1 | Alur normal | Member bertambah 30 hari |
| 2 | `complete` dipanggil dua kali, juga bersamaan | Tetap 30 hari, bukan 60 |
| 3 | Jumlah di layar diubah menjadi 0,01 Pi | Ditolak saat persetujuan |
| 4 | Pembayaran milik user lain | Ditolak |
| 5 | Pembayaran dari jaringan Testnet dikirim ke Production | Ditolak |
| 6 | Pi menjawab error saat `complete` | Hak tidak diberikan, pesanan tetap `approved`, bisa dicoba lagi |
| 7 | Koneksi putus setelah user membayar | Selesai sendiri saat login berikutnya |
| 8 | Pembayaran tertunda tanpa transaksi | Dibatalkan, dan user bisa membayar lagi |
| 9 | Grup penuh saat pesanan dibuat | Ditolak sebelum pembayaran |
| 10 | Grup menjadi penuh di antara persetujuan dan selesai | Teman tetap diterima, karena Pi tidak bisa dikembalikan |

Batas 10 orang diperiksa saat pesanan dibuat dan saat persetujuan. Setelah user membayar, ia selalu diterima.

## Daftar ancaman

| Ancaman | Penangkal |
|---|---|
| Orang mengaku sebagai user lain | Identitas hanya dari `GET /v2/me` |
| Membuka data orang lain dengan menebak ID | Setiap pencarian menyertakan `user_id` pemilik sesi. ID acak |
| Mendapat member tanpa membayar | Hak hanya diberikan setelah `complete` berhasil di server |
| Mengubah harga dari layar | Harga dari server, dicocokkan saat persetujuan |
| Kunci Pi bocor | Hanya di variabel Railway. Pemeriksaan otomatis mencari pola kunci di repo |
| Database bocor | Jumlah uang dan isi catatan terenkripsi, kuncinya di tempat lain |
| Menebak kode undangan | Kode acak 10 karakter, dan percobaan dibatasi |
| Skrip jahat dari isi catatan atau nama | React menampilkan sebagai teks. Dilarang memakai `dangerouslySetInnerHTML` |
| Aplikasi dibingkai situs penipu | `frame-ancestors` hanya untuk Pi |
| Mengganggu teman dengan pengingat | Satu kali per hari per teman |
| Tugas harian berjalan dua kali | Kunci unik di `job_runs` dan `notifications` |

## Uji di HP sungguhan

- [ ] Layar pertama muncul tanpa login di Chrome Android dan Safari iPhone
- [ ] Alamat PiNet terbuka di browser biasa
- [ ] Login di Pi Browser Android dan iPhone
- [ ] Tutup lalu buka lagi: data masih ada setelah login
- [ ] Bayar, batalkan, lalu bayar lagi
- [ ] Matikan internet tepat setelah membayar, lalu buka lagi
- [ ] Papan ketik tidak menutupi kolom isian
- [ ] Menu berbagi terbuka dan tautannya benar
- [ ] Notifikasi masuk dan membuka layar yang tepat
- [ ] Bahasa Inggris di semua layar, tanpa teks terpotong

## Uji dengan orang lain (3 Januari)

Tiga sampai lima orang di luar tim. Beri HP dan satu kalimat: "Kamu ingin ke Osaka bulan Juni." Lalu diam dan perhatikan.

Catat empat hal:

1. Berapa detik sampai ia menyebut target dengan benar?
2. Apakah ia mengira uangnya disimpan di aplikasi?
3. Apakah ia mengerti bahwa bonus Pi hanya perkiraan?
4. Setelah melihat isi member, apakah ia mau membayar 10 Pi? Kenapa?

Kalau dua orang atau lebih salah paham di nomor 2, perbaiki kalimat di layar pertama sebelum hal lain.

## Sebelum submit

- [ ] Semua tes otomatis lulus
- [ ] `sandbox` bernilai `false` di Production
- [ ] Tidak ada kunci di repo, termasuk di riwayat Git
- [ ] Log dibaca setelah satu alur penuh: tidak ada token atau jumlah uang
- [ ] Hapus akun dicoba, lalu database diperiksa
- [ ] Cadangan database pernah dipulihkan satu kali
