# 06. Teknologi dan arsitektur

## Teknologi yang dipakai

| Bagian | Pilihan | Alasan | Yang ditolak |
|---|---|---|---|
| Bahasa | TypeScript di semua bagian | Satu bahasa, dan modul hitungan dipakai bersama oleh HP dan server | |
| Aplikasi | Next.js (App Router): tampilan dan API dalam satu proyek | Satu deploy dan satu domain. Pi memeriksa satu domain per aplikasi | Tampilan dan API terpisah: dua deploy, tambah pengaturan CORS |
| Runtime | Node.js 24 | Sudah dipakai tim di proyek lain | |
| Paket | pnpm | Sama | |
| Database | Postgres | Pembayaran butuh transaksi database yang pasti | SQLite: cadangan dan akses dari tugas harian lebih repot |
| Akses database | Drizzle | Tipe ikut dari skema, sudah dikenal tim | |
| Pemeriksaan masukan | zod | Skema dipakai di API dan formulir | |
| Tampilan | Tailwind CSS | Cepat untuk layar HP | |
| Sesi | JWT lewat pustaka jose, dikirim di header | Cookie tidak bisa diandalkan di iPhone (C-10) | Cookie sesi |
| Tes | Vitest, dan Playwright untuk satu alur utama | | |
| Deploy | Vercel, Neon Postgres, Vercel Cron (D-22). Gambar di bawah masih menulis Railway, susunannya sama | Lihat [hosting.md](hosting.md) | VPS |
| Pi | `pi-sdk.js` di tampilan, Platform API di server | Pi melarang mengganti SDK dengan pembungkus lain | |

Pakai versi stabil terbaru saat proyek dimulai, lalu kunci di `pnpm-lock.yaml`. Jangan menaikkan versi besar setelah 2 Januari.

Dua pengecualian, dicek 27 Desember 2026: TypeScript 6 (bukan 7) dan ESLint 9 (bukan 10), karena `typescript-eslint` dan plugin di `eslint-config-next` belum mendukung versi yang lebih baru.

**Tidak dipakai di versi pertama:** Redis, antrean, WebSocket, AI, kontrak pintar, dan aplikasi HP terpisah. Tidak ada kebutuhan yang memerlukannya.

## Gambaran besar

```text
┌──────────────── HP user ────────────────┐
│ Pi Browser (atau browser biasa)         │
│  ├─ Layar Leewayfarer                   │
│  ├─ Modul hitungan (sama dengan server) │
│  └─ pi-sdk.js: login, bayar, berbagi    │
└───────────────┬─────────────────────────┘
                │ HTTPS, sesi di header Authorization
┌───────────────▼──────────── Railway ─────────────────────┐
│ web: Next.js                                             │
│  ├─ halaman                                              │
│  ├─ /api/...                                             │
│  └─ /validation-key.txt                                  │
│          │                                               │
│          ▼                                               │
│ Postgres  ◄────── cron-daily: satu kali sehari, 20.00 WIB│
└──────────┬────────────────────────────┬──────────────────┘
           ▼                            ▼
   Pi Platform API            Frankfurter, CoinGecko
```

## Struktur folder

```text
leewayfarer/
├─ CLAUDE.md
├─ docs/                     dokumen ini
├─ data/cities.json          biaya kota beserta sumber dan tanggalnya
├─ src/
│  ├─ app/                   halaman dan rute API
│  ├─ core/                  modul hitungan. Tidak boleh memanggil jaringan atau database
│  │  ├─ plan.ts             target, sisa, setoran harian
│  │  ├─ budget.ts           batas belanja, perkiraan mundur
│  │  ├─ pi-bonus.ts
│  │  ├─ group.ts            persentase dan "tertinggal"
│  │  ├─ membership.ts       masa coba dan masa member
│  │  ├─ quick-entry.ts      membaca "kopi 20rb"
│  │  ├─ dates.ts            tanggal Jakarta dan selisih hari
│  │  └─ rounding.ts         pembulatan yang aman dari galat desimal
│  ├─ server/
│  │  ├─ pi.ts               satu-satunya tempat memanggil Pi Platform
│  │  ├─ payments.ts         pesanan dan status pembayaran
│  │  ├─ rates.ts            Frankfurter dan CoinGecko
│  │  ├─ session.ts
│  │  ├─ crypto.ts           enkripsi jumlah uang
│  │  └─ db/                 skema dan migrasi Drizzle
│  ├─ client/pi.ts           satu-satunya tempat memanggil window.Pi
│  ├─ cities.ts, currencies.ts  daftar kota dan mata uang yang diterima
│  └─ i18n/                  satu file per bahasa, 10 bahasa
└─ tests/
```

Aturan batas:

- `core/` murni hitungan. Masuk angka, keluar angka. Ini yang membuat rumus mudah dites.
- Hanya `server/pi.ts` yang memegang kunci Pi.
- Hanya `client/pi.ts` yang menyentuh `window.Pi`, supaya mudah diganti tiruan saat tes.

## Alur utama

### Login

1. User menekan tombol. `Pi.authenticate(['username','payments'], onIncompletePayment)` dipanggil.
2. HP mengirim `accessToken` ke `POST /api/auth/pi`.
3. Server memanggil `GET /v2/me` ke Pi. Kalau berhasil, akun dibuat atau diambil berdasarkan `uid`.
4. Server mengembalikan JWT milik kita (berlaku 24 jam, angka awal). HP menyimpannya di memori.
5. Isian perjalanan sebelum login dikirim ke `POST /api/trips`.

Di iPhone sesi bisa hilang saat aplikasi ditutup. User menekan masuk lagi, dan datanya tetap ada karena tersimpan di server.

### Pembayaran

```text
HP                          Server kita                    Pi
│ POST /api/orders ───────────► buat pesanan (created)
│ ◄──── jumlah, memo, orderId
│ Pi.createPayment(...) ─────────────────────────────────► 
│ ◄──────────────── onReadyForServerApproval(paymentId)
│ POST /api/payments/approve ─► ambil data pembayaran ───► 
│                               cocokkan, lalu setujui ──► 
│ user konfirmasi di dompet ─────────────────────────────►
│ ◄──────── onReadyForServerCompletion(paymentId, txid)
│ POST /api/payments/complete ► nyatakan selesai ────────► 
│                               kalau 200: beri hak user
│ ◄──── status member baru
```

Status pesanan: `created` → `approved` → `completed`, atau `cancelled` / `failed`. Hak user diberikan di transaksi database yang sama dengan perubahan ke `completed`, sehingga tidak mungkin terjadi dua kali.

### Tugas harian (13.00 UTC, 20.00 WIB)

Vercel Cron memanggil `GET /api/cron/daily`, dan isinya di `src/server/daily.ts`.

1. Catat mulai di `job_runs`. Kalau tanggal ini sudah selesai atau sedang berjalan, berhenti.
2. Ambil kurs setiap mata uang yang dipakai perjalanan yang belum berangkat. Setiap sumber dicoba dua kali.
3. Ambil harga Pi.
4. Ganti kurs setiap perjalanan milik member yang aktif dan belum berangkat, sehingga targetnya ikut berubah. Target sebelumnya disimpan di `alert_base_target`.
5. (T-53) Tentukan notifikasi: kabar kurs, atau pengingat mencatat. Maksimal satu per user.
6. (T-53) Kirim ke Pi, maksimal 256 per permintaan.
7. Catat `done`, atau `failed` kalau ada yang gagal. Hari yang `failed` boleh dijalankan lagi, dan yang terputus lebih dari 10 menit juga. Vercel tidak mengulang sendiri.

## Data di mana

| Data | Di HP | Di server |
|---|---|---|
| Isian sebelum login | Di memori | Tidak |
| Sesi | Di memori | Tidak disimpan |
| Perjalanan, setoran, catatan | Hanya tampilan sementara | Ya. Jumlah dan isi catatan dienkripsi |
| Jumlah Pi untuk bonus | Tidak | Ya, bersama perjalanan |
| Kurs, harga Pi, biaya kota | Salinan sementara | Ya |
| Kunci rahasia | Tidak pernah | Variabel lingkungan |

## Dua lingkungan

| | Staging | Production |
|---|---|---|
| Aplikasi di konsol Pi | Leewayfarer (Staging) | Leewayfarer |
| Jaringan | Testnet, Test Pi | Mainnet, Pi asli |
| Domain | Alamat gratis Railway | Domain sendiri |
| Database | Terpisah | Terpisah |
| Kunci Pi | Berbeda | Berbeda |
| Cabang Git | `staging` | `main` |

Domainnya harus berbeda. Pi menolak satu domain dipakai dua aplikasi (**Terbukti**, panduan Launch, 27 Desember 2026).
