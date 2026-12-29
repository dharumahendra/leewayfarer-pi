# Hosting

**Sejak 27 Desember 2026 kita memakai Vercel (D-22).** Bagian ini yang berlaku. Rencana Railway di bawahnya disimpan sebagai cadangan.

## Yang berlaku sekarang: Vercel

| Bagian | Di mana |
|---|---|
| Tampilan dan API | Dua proyek Vercel dari repo yang sama, karena Pi menolak satu domain untuk dua aplikasi |
| Staging | `leewayfarer-staging.vercel.app`, cabang `staging` |
| Production | `leewayfarer.vercel.app`, cabang `main` |
| Database | Neon Postgres di Singapura, terpisah untuk Staging (proyek `leewayfarer-staging`) dan Production (belum dibuat) |
| Tugas harian | Vercel Cron memanggil `/api/cron/daily` dengan `CRON_SECRET`, jadwal `0 13 * * *` UTC |

Dibaca 27 Desember 2026:

- [Syarat Vercel](https://vercel.com/legal/terms): paket Hobby hanya untuk pemakaian pribadi atau non-komersial. Kita menerima bayaran Pi, jadi pakai paket Pro sebelum pembayaran Pi asli dibuka. Masa coba Pro 14 hari.
- [Cron di Hobby](https://vercel.com/docs/cron-jobs/usage-and-pricing): sekali sehari, dan jamnya hanya dijamin di dalam jam yang sama, jadi pengingat bisa tiba antara 20.00 dan 20.59 WIB.
- Dibaca 29 Desember 2026: Vercel menyebut Cron Jobs fitur lama yang nanti dipindah ke [Schedules](https://vercel.com/docs/schedules), tanpa tanggal. Untuk lomba tetap dipakai. Mengganti `CRON_SECRET` baru berlaku setelah deploy.

**Mengubah database:** ubah `src/server/db/schema.ts`, jalankan `pnpm db:generate`, lalu `pnpm db:migrate` **sebelum** deploy. `db:migrate` memakai `DATABASE_URL` dari `.env.local`.

**Cara deploy Staging sekarang:** `pnpm dlx vercel@latest deploy --prod` dari folder proyek. Deploy otomatis dari cabang `staging` belum dipasang.

**Mengganti domain** setelah terdaftar di Pi berarti verifikasi ulang, dan alamat PiNet bisa ikut berubah. Lakukan sebelum listing diajukan dan sebelum video direkam, atau tunda sampai sesudah pengumuman.

## Cadangan: Railway

Satu akun Railway cukup untuk aplikasi, database, dan tugas harian. Di luar itu hanya perlu satu domain.

## Apa di-deploy di mana

| Bagian | Di mana | Butuh |
|---|---|---|
| Tampilan dan API (`web`) | Railway, dari repo GitHub | Selalu menyala di Production |
| Database (`postgres`) | Railway Postgres | Volume beberapa ratus MB, tanpa akses publik |
| Tugas harian (`cron-daily`) | Railway, repo yang sama, perintah mulai berbeda | Jadwal `0 13 * * *` (UTC), yaitu 20.00 WIB |
| Domain Production | Penyedia domain mana pun, diarahkan ke Railway | Tidak diawali "pi" |
| Domain Staging | Alamat gratis `*.up.railway.app` | |
| Pendaftaran aplikasi, dompet, listing | Konsol Pi | Akun Pi, KYC |
| Kode dan pemeriksaan otomatis | GitHub | Repo publik (D-25) |
| Kurs | Frankfurter | Tanpa kunci |
| Harga Pi | CoinGecko | Kunci Demo gratis, disarankan |
| Video | YouTube, terbuka untuk umum | |

Tidak perlu: kontrak pintar, node Pi sendiri, Redis, penyimpanan berkas, atau layanan email.

## Kenapa Railway

| Pilihan | Biaya | Putusan |
|---|---|---|
| **Railway Hobby** | $5 per bulan, termasuk $5 pemakaian | **Dipilih.** Semua di satu tempat, server selalu menyala, tugas harian bawaan. Pegawai Railway membenarkan bahwa syaratnya tidak mengaitkan pemakaian bisnis dengan paket tertentu ([sumber](https://station.railway.com/questions/is-hobby-allowed-for-an-internal-busines-08463624)) |
| Railway Free | $0 | Tidak cukup. Server tidur saat sepi, tanpa database terkelola, dan tugas harian hanya di masa percobaan |
| Vercel Hobby + Neon | $0 | Tidak boleh. Syarat Vercel membatasi paket ini untuk pemakaian pribadi atau non-komersial, sedangkan kita menerima bayaran Pi |
| Vercel Pro + Neon Free | $20 per bulan, ada masa coba 14 hari | Cadangan kalau Railway bermasalah |
| VPS sendiri | Mulai beberapa euro per bulan | Terlalu banyak yang diurus untuk 10 hari |

Harga dan syarat dibaca 27 Desember 2026.

## Perkiraan biaya

Tarif Railway dihitung per detik. Untuk satu bulan penuh kira-kira $10 per GB memori, $20 per vCPU, dan $0,16 per GB penyimpanan.

| Bagian | Dugaan pemakaian | Per bulan |
|---|---|---|
| `web` Production | 0,3 GB, 0,03 vCPU | $3,60 |
| `postgres` Production | 0,15 GB, 0,02 vCPU, 0,5 GB simpanan | $2,00 |
| `cron-daily` | Beberapa menit per hari | Hampir nol |
| Staging | Setengahnya kalau `web` dibiarkan tidur | $2,80 |
| **Jumlah** | | **sekitar $8** |

Dikurangi $5 yang sudah termasuk paket, tagihannya kira-kira **$5 ditambah $3**. Ini dugaan. Pasang batas pengeluaran di Railway, lalu periksa setelah tiga hari.

Domain sekitar $10 sampai $15 per tahun, tergantung akhiran.

**Membeli domain dan memasukkan kartu dilakukan sendiri oleh tim.**

## Susunan di Railway

Satu proyek, dua lingkungan. Isinya sama, datanya terpisah.

```text
Proyek leewayfarer
├─ staging      ← cabang staging
│   ├─ web        https://....up.railway.app
│   ├─ postgres
│   └─ cron-daily
└─ production   ← cabang main
    ├─ web        https://<domain sendiri>
    ├─ postgres
    └─ cron-daily
```

## Langkah pertama kali

1. Buat proyek di Railway dari repo GitHub.
2. Tambah Postgres. Salin `DATABASE_URL` sebagai rujukan variabel, bukan disalin nilainya.
3. Layanan `web`:
   - Perintah build `pnpm build`, perintah mulai `pnpm start`
   - Perintah sebelum deploy `pnpm db:migrate`
   - Pemeriksaan kesehatan `/api/health`
   - Wilayah Singapura kalau tersedia, paling dekat dengan user
4. Layanan `cron-daily`: repo yang sama, perintah mulai `pnpm job:daily`, jadwal `0 13 * * *`. Prosesnya harus keluar setelah selesai.
5. Isi variabel sesuai [keys.md](keys.md).
6. Buat alamat publik untuk `web`, lalu daftarkan dan verifikasi di konsol Pi (file 09, bagian 10).
7. Ulangi untuk Production dengan domain sendiri. App Sleeping dimatikan.
8. Nyalakan cadangan database harian di tab Backups pada layanan Postgres. Di paket selain Pro jadwalnya **mati sejak awal**, jadi harus dinyalakan sendiri. Cadangan harian disimpan 6 hari ([sumber](https://docs.railway.com/volumes/backups), dibaca 27 Desember 2026). Menghapus isi volume juga menghapus semua cadangannya.

## Setiap deploy

1. Gabungkan ke `staging`. Railway deploy sendiri.
2. Coba di Pi Browser.
3. Gabungkan `staging` ke `main`.
4. Buka `/api/health` di Production, lalu lakukan satu alur singkat.

Kalau rusak, pakai rollback di Railway dulu, baru cari sebabnya.

## Yang perlu diperiksa setelah deploy

- [ ] Alamat dibuka dengan HTTPS
- [ ] `/validation-key.txt` menampilkan kunci yang benar sebagai teks polos
- [ ] Header `frame-ancestors` benar dan `X-Frame-Options` tidak ada
- [ ] Layar pertama terbuka di Chrome tanpa login
- [ ] `cron-daily` pernah berjalan sekali dan statusnya selesai, bukan aktif
