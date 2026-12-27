# 05. Kebutuhan non-fungsional

Angka di sini adalah target. Yang ditandai **angka awal** boleh diubah setelah diukur.

## Kecepatan (PERF)

| ID | Kebutuhan | Cara memeriksa |
|---|---|---|
| NFR-PERF-01 | Layar pertama terlihat di bawah 3 detik pada HP murah dengan 4G (angka awal) | Lighthouse mode HP, dan satu HP sungguhan |
| NFR-PERF-02 | Mengubah isian langsung mengubah angka, tanpa menunggu server | Hitungan berjalan di HP memakai modul yang sama dengan server |
| NFR-PERF-03 | Persetujuan pembayaran selesai di bawah 3 detik (angka awal) | Catatan waktu di server. Pi mengulang sekitar setiap 10 detik kalau gagal |
| NFR-PERF-04 | Tugas harian selesai di bawah 5 menit untuk 1.000 user (angka awal) | Catatan `job_runs` |

## Keandalan (REL)

| ID | Kebutuhan | Cara memeriksa |
|---|---|---|
| NFR-REL-01 | Aplikasi tetap menghitung saat Frankfurter atau CoinGecko mati | Matikan sambungan ke keduanya. Kurs terakhir dipakai dan tanggalnya terlihat |
| NFR-REL-02 | Semua rute pembayaran aman dipanggil berulang | Tes otomatis memanggil dua kali |
| NFR-REL-03 | Server Production tidak tidur saat sepi | Pengaturan Railway: App Sleeping mati di Production |
| NFR-REL-04 | Database Production dicadangkan setiap hari | Cadangan hari kemarin ada, dan satu kali percobaan pemulihan |
| NFR-REL-05 | Bisa kembali ke versi sebelumnya di bawah 5 menit | Tombol rollback di Railway, dicoba sekali |

## Keamanan (SEC)

| ID | Kebutuhan | Cara memeriksa |
|---|---|---|
| NFR-SEC-01 | Kunci Pi hanya ada di server | Cari nama variabelnya di berkas hasil build untuk browser. Harus kosong |
| NFR-SEC-02 | Identitas selalu dari server, bukan dari layar user | Rute berlogin menolak permintaan tanpa sesi |
| NFR-SEC-03 | User hanya bisa membuka datanya sendiri | Tes: user A meminta perjalanan milik user B, jawabannya 404 |
| NFR-SEC-04 | Setiap masukan diperiksa bentuknya | Skema zod di setiap rute |
| NFR-SEC-05 | Aplikasi hanya boleh dibingkai oleh Pi | Header `frame-ancestors` sesuai file 09, tanpa `X-Frame-Options` |
| NFR-SEC-06 | Ada batas permintaan per user dan per alamat | Login, pesanan, dan undangan dibatasi |
| NFR-SEC-07 | Log tidak memuat token, kunci, jumlah uang, atau isi catatan | Baca log setelah satu alur penuh |

## Privasi (PRIV)

| ID | Kebutuhan |
|---|---|
| NFR-PRIV-01 | Data yang diminta hanya ID dan nama pengguna Pi. Tidak ada email, nomor HP, lokasi, atau kontak |
| NFR-PRIV-02 | Jumlah uang dan isi catatan dienkripsi sebelum masuk database (AES-256-GCM, kunci di server) |
| NFR-PRIV-03 | Anggota grup hanya menerima persentase. Server tidak pernah mengirim rupiah milik orang lain |
| NFR-PRIV-04 | Hapus akun menghapus semua catatan keuangan saat itu juga. Salinan di cadangan hilang mengikuti masa simpan cadangan |
| NFR-PRIV-05 | Kebijakan privasi bisa dibuka tanpa login, dan isinya sama dengan kenyataan |
| NFR-PRIV-06 | Tidak ada pelacak iklan atau analitik pihak ketiga di versi pertama |

**Kenapa disimpan di server, bukan di HP.** Awalnya catatan keuangan akan disimpan di HP. Dokumentasi Pi menyebut Pi Browser memuat aplikasi di dalam bingkai dan iPhone menganggapnya pihak ketiga. Dokumentasi WebKit menyebut penyimpanan pihak ketiga bersifat sementara, sehingga catatan bisa hilang saat aplikasi ditutup. Untuk aplikasi yang dipakai harian, itu tidak bisa diterima. Enkripsi di NFR-PRIV-02 adalah gantinya. Lihat D-09.

Batas perlindungan ini perlu jujur disampaikan: enkripsi melindungi dari database yang bocor. Pemegang akses server tetap bisa membaca datanya.

## Kemudahan pakai (UX)

| ID | Kebutuhan |
|---|---|
| NFR-UX-01 | Nyaman di layar selebar 360 piksel, dipakai dengan satu tangan |
| NFR-UX-02 | Teks minimal 16 piksel, tombol minimal 44 piksel, kontras minimal 4,5 banding 1 |
| NFR-UX-03 | Warna tidak menjadi satu-satunya penanda. "Lebih lambat" selalu ditulis |
| NFR-UX-04 | Tidak ada istilah kripto selain "Pi" dan "dompet" |
| NFR-UX-05 | Setiap layar punya keadaan kosong, sedang memuat, dan gagal |
| NFR-UX-06 | Kalimat tidak menyalahkan. "12 hari lebih lambat", bukan "kamu boros" |

## Kesesuaian (COMP)

| ID | Kebutuhan |
|---|---|
| NFR-COMP-01 | Berjalan di Pi Browser versi terbaru untuk Android dan iPhone |
| NFR-COMP-02 | Layar pertama, pratinjau undangan, dan kebijakan privasi berjalan di Chrome dan Safari biasa |
| NFR-COMP-03 | Memenuhi semua aturan listing Pi ([09](09-pi-development-guide.md)) |
| NFR-COMP-04 | Harga Pi disertai sumbernya, sesuai aturan CoinGecko |

## Perawatan (MNT)

| ID | Kebutuhan |
|---|---|
| NFR-MNT-01 | Rumus hanya ada di satu modul dan setiap rumus punya tes |
| NFR-MNT-02 | Harga, lama masa coba, dan ambang kabar kurs diatur dari server tanpa mengubah kode |
| NFR-MNT-03 | Pemeriksaan tipe, lint, dan tes berjalan otomatis setiap kode didorong ke GitHub |
| NFR-MNT-04 | Dokumen di folder ini diperbarui bersamaan dengan kodenya |
