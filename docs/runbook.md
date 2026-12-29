# Runbook

Apa yang dilakukan saat ada masalah. Setiap kejadian dicatat satu baris di [PROGRESS.md](PROGRESS.md).

## Periksa dulu

1. `/api/health`: aplikasi, database, dan umur kurs.
2. Log `web` di Railway untuk 15 menit terakhir.
3. Status Railway dan pengumuman Pi. Bisa jadi bukan dari kita.

Kalau masalah muncul tepat setelah deploy, **rollback dulu**, baru cari sebabnya.

## Masalah dan tindakan

| Gejala | Kemungkinan sebab | Tindakan |
|---|---|---|
| Layar kosong di Pi Browser, normal di Chrome | Header bingkai salah | Periksa `frame-ancestors`, pastikan `X-Frame-Options` tidak ada |
| `window.Pi` tidak ada | Skrip SDK tidak termuat | Periksa tag skrip dan CSP |
| Login gagal untuk semua orang | `sandbox` salah, atau kunci dari aplikasi lain | Cocokkan variabel dengan lingkungannya |
| "App Wallet Misconfigured" | Dompet aplikasi belum siap | Selesaikan di `wallet_setup_url`. Sementara itu `PAYMENTS_ENABLED=false` |
| Pembayaran berhenti di persetujuan | Server terlalu lambat, atau pesanan tidak cocok | Cari `paymentId` di log |
| Verifikasi domain gagal | `/validation-key.txt` tidak cocok, atau domain dipakai aplikasi lain | Buka alamatnya langsung dan bandingkan |
| Kurs tidak berubah | Tugas harian gagal atau tidak dipanggil | Lihat baris hari ini di `job_runs`: `detail` menulis apa yang gagal. Jalankan ulang di Vercel → Settings → Cron Jobs → Run. Hari yang sudah `done` tidak diulang |
| Bonus Pi hilang | Harga lebih lama dari 48 jam | Periksa CoinGecko dan batas pemakaiannya |
| Notifikasi tidak masuk | Izin belum diberikan, atau batas harian | Periksa pengaturan user dan jawaban Pi |

## User sudah membayar tetapi belum menjadi member

1. Minta nama pengguna Pi dan waktu membayar. **Jangan** meminta kata sandi, passphrase, atau tangkapan layar dompet.
2. Cari pesanannya di database.
3. Ambil data pembayarannya dari Pi dengan `GET /v2/payments/{id}`.

| Kata Pi | Tindakan |
|---|---|
| Ada `txid`, belum `developer_completed` | Panggil rute penyelesaian. Hak diberikan otomatis |
| Sudah `developer_completed`, tetapi pesanan kita belum | Jalankan rute yang sama. Hak diberikan satu kali |
| Tidak ada `txid` | User belum membayar. Batalkan pembayarannya |

Jangan mengubah `member_until` langsung di database, kecuali semua cara di atas gagal. Kalau terpaksa, catat alasannya.

## User kehilangan data setelah mencabut izin

`uid` berubah kalau user mencabut izin aplikasi lalu masuk lagi, sehingga ia terlihat sebagai orang baru.

1. Pastikan ia bisa login dengan akun Pi yang nama penggunanya sama.
2. Cari akun lama dengan nama pengguna itu.
3. Pindahkan `pi_uid` baru ke akun lama, hapus akun baru yang kosong, dan catat.

Tidak dilakukan otomatis di versi pertama.

## Memulihkan database

1. Hentikan `web` dan `cron-daily`.
2. Di tab Backups, pilih **Restore into new service**, sehingga cadangan masuk ke database **baru** dan yang lama tidak tertimpa.
3. Arahkan `DATABASE_URL` ke database baru, lalu nyalakan `web`.
4. Untuk pembayaran yang terjadi setelah cadangan dibuat, ambil statusnya satu per satu dari Pi.
5. Database lama dihapus hanya setelah semuanya dipastikan benar.

Dicoba sekali di Staging sebelum submit.

## Menutup pembayaran sementara

Ubah `PAYMENTS_ENABLED` menjadi `false` di Railway. Tombol bayar berganti keterangan. Pembayaran yang sudah berjalan tetap diselesaikan.
