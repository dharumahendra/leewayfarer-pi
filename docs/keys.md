# Kunci dan variabel

**File ini hanya berisi nama, tidak pernah nilainya.**

## Aturan

1. Nilai rahasia hanya ada di variabel Railway dan di `.env.local` di laptop masing-masing.
2. `.env.local` masuk `.gitignore` sebelum commit pertama. Yang masuk repo hanya `.env.example` tanpa nilai.
3. Tidak pernah ditempel di chat, tangkapan layar, video, atau tiket.
4. Staging dan Production tidak pernah berbagi kunci.
5. Variabel yang diawali `NEXT_PUBLIC_` terlihat oleh semua orang. Jangan taruh rahasia di sana.

## Variabel rahasia

| Nama | Untuk apa | Dari mana | Dipakai di |
|---|---|---|---|
| `PI_NETWORK_API_KEY` | Menyetujui pembayaran dan mengirim notifikasi | Konsol Pi → Settings → API key | `web`, `cron-daily` |
| `PI_VALIDATION_KEY` | Isi `/validation-key.txt` | Hasil verifikasi domain | `web` |
| `DATABASE_URL` | Sambungan database | Neon → proyek → Connect, dengan *Connection pooling* menyala | `web`, `cron-daily` |
| `SESSION_SECRET` | Menandatangani sesi | Dibuat acak, 32 byte | `web` |
| `DATA_ENCRYPTION_KEY` | Mengenkripsi jumlah uang dan catatan, dan membuat sidik masa coba. Laptop dan Staging memakai nilai yang sama, karena database-nya sama | Dibuat acak, 32 byte | `web`, `cron-daily` |
| `CRON_SECRET` | Memastikan hanya Vercel Cron yang memanggil tugas harian | Dibuat acak, 32 byte | `web` |
| `COINGECKO_DEMO_KEY` | Harga Pi (boleh kosong) | Akun CoinGecko | `web`, `cron-daily` |

Membuat nilai acak di laptop:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## Variabel biasa

| Nama | Contoh | Catatan |
|---|---|---|
| `APP_ENV` | `staging` atau `production` | Dicocokkan dengan jaringan pembayaran |
| `NEXT_PUBLIC_APP_URL` | `https://...` | Untuk tautan undangan |
| `NEXT_PUBLIC_PI_SANDBOX` | `false` | `true` hanya di laptop |
| `PAYMENTS_ENABLED` | `true` | `false` selama dompet Production belum disetujui |
| `PRICE_MEMBER_PI` | `10` | Angka awal |
| `PRICE_GROUP_JOIN_PI` | `1` | |
| `TRIAL_DAYS` | `7` | |
| `RATE_ALERT_PCT` | `2` | |

## Dompet aplikasi

| Kunci | Tempat |
|---|---|
| Kunci pribadi dompet Staging | Pengelola kata sandi milik tim |
| Kunci pribadi dompet Production | Pengelola kata sandi, ditambah satu salinan di atas kertas. **Tidak bisa dipulihkan kalau hilang** |

Kunci pribadi dompet **tidak** dipasang di server. Menerima pembayaran tidak memerlukannya.

## Kalau bocor

| Kunci | Tindakan |
|---|---|
| `PI_NETWORK_API_KEY` | Buat kunci baru di konsol, pasang di Railway, deploy ulang. Kunci lama langsung mati, jadi pembayaran terhenti sampai deploy selesai |
| `SESSION_SECRET` | Ganti. Semua user harus login lagi |
| `DATA_ENCRYPTION_KEY` | Jangan langsung diganti, karena data lama tidak akan terbaca. Enkripsi ulang dengan skrip, lalu buang kunci lama. Sidik masa coba milik akun yang sudah dihapus tidak bisa dibuat ulang |
| `DATABASE_URL` | Ganti kata sandi database di Railway |
| Kunci pribadi dompet | Pindahkan Pi ke dompet lain dan hubungi tim Pi |

`DATA_ENCRYPTION_KEY` juga perlu satu salinan di pengelola kata sandi. Tanpa kunci ini, cadangan database tidak bisa dibaca.
