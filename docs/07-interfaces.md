# 07. Antarmuka: API, layanan luar, dan database

Ubah file ini **sebelum** mengubah kodenya.

## Aturan umum API kita

- Semua di bawah `/api`. Bentuk data JSON.
- Rute berlogin membutuhkan header `Authorization: Bearer <sesi>`.
- Rupiah dikirim sebagai bilangan bulat. Pi dikirim sebagai teks desimal, misalnya `"10"`.
- Tanggal `YYYY-MM-DD` waktu Jakarta. Waktu lengkap memakai ISO 8601 UTC.
- Bentuk error: `{ "error": { "code": "GROUP_FULL", "message": "..." } }`. Layar menerjemahkan dari `code`.

| Kode HTTP | Arti |
|---|---|
| 400 | Isian salah |
| 401 | Belum login atau sesi habis |
| 402 | Butuh member |
| 404 | Tidak ada, atau bukan milikmu |
| 409 | Bentrok, misalnya grup penuh atau pembayaran tidak cocok |
| 429 | Terlalu sering |
| 502 | Pi atau layanan luar gagal |

## Rute tanpa login

| Rute | Hasil |
|---|---|
| `GET /api/health` | `{ status, database, latestRate: { date, fetchedAt, ageHours } }`. `latestRate` `null` kalau belum ada kurs. 503 kalau database mati |
| `GET /api/cities` | Daftar kota, sama dengan isi `data/cities.json` di bawah |
| `GET /api/rates/:currency` | `{ base, quote: "IDR", rate, date }`. 400 kalau mata uangnya tidak ada di daftar di bawah |
| `GET /api/pi-price` | `{ idr, usd, pricedAt, stale }`. `stale` kalau `pricedAt` lebih lama dari 48 jam |
| `GET /api/groups/:code` | `{ city, month, memberCount, full }`. Tanpa nama |
| `GET /validation-key.txt` | Isi `PI_VALIDATION_KEY` sebagai teks polos |
| `GET /api/cron/daily` | Hanya untuk Vercel Cron, dengan `Authorization: Bearer <CRON_SECRET>`. `{ status: "done" \| "failed" \| "skipped", rates, trips, failed }`. 401 kalau kuncinya salah atau belum dipasang, 500 kalau `failed` |

**Kurs dan harga Pi** dibaca dari database. Kalau pengambilan terakhir lebih lama dari satu jam, server mengambil yang baru dulu. Kalau sumbernya mati, angka terakhir yang dipakai beserta tanggalnya. 502 `SOURCE_UNAVAILABLE` hanya kalau sumbernya mati dan belum pernah ada yang tersimpan.

## Rute berlogin

### Akun

| Rute | Isi | Hasil |
|---|---|---|
| `POST /api/auth/pi` | `{ accessToken }` (tanpa sesi) | `{ session, user, membership }` |
| `GET /api/me` | | `{ user, membership }` |
| `PATCH /api/me` | `{ locale?, notifications? }` | `{ user }` |
| `DELETE /api/me` | `{ confirm: true }` | 204. Akun dan semua datanya langsung terhapus. Sesinya tidak berlaku lagi |

`user`: `{ username, locale, notifications }`. `uid` dari Pi tidak pernah dikirim ke HP.

`membership`: `{ status: "trial" | "active" | "expired" | "none", until }`

`session` berlaku 24 jam. Login dibatasi 60 kali per alamat jaringan dalam 10 menit (angka awal), lalu 429 `RATE_LIMITED`. `GET /api/me` menjawab 401 kalau akunnya sudah dihapus.

### Perjalanan dan setoran

| Rute | Isi | Hasil |
|---|---|---|
| `GET /api/trips` | | `{ trips: [{ id, cityId, departDate, percent }] }`, terbaru dulu |
| `POST /api/trips` | Lihat di bawah | 201 `{ trip, membership }`. 402 `MEMBER_REQUIRED` kalau melebihi batas gratis |
| `GET /api/trips/:id` | | **Ringkasan**, lihat di bawah |
| `PATCH /api/trips/:id` | Sama seperti `POST /api/trips`, semua isian | Ringkasan baru. Kursnya ikut diperbarui |
| `DELETE /api/trips/:id` | | 204 |
| `POST /api/trips/:id/refresh-rate` | | Ringkasan dengan kurs terbaru |
| `POST /api/trips/:id/savings` | `{ amountIdr, date }` | 201, ringkasan baru |
| `PATCH` / `DELETE /api/savings/:id` | `{ amountIdr, date }` untuk `PATCH` | Ringkasan baru |

```json
{
  "cityId": "osaka",
  "departDate": "2027-06-05",
  "days": 5,
  "dailyCostForeign": 8000,
  "flightIdr": 4500000,
  "otherIdr": 473000,
  "bufferPct": 5,
  "capacityIdrPerDay": 50000,
  "openingSavedIdr": 2000000,
  "piAmount": "500"
}
```

Mata uang dan kurs tidak dikirim dari HP. Server mengambilnya dari kota dan dari `fx_rates`. `trip` berisi isian di atas ditambah `id`, `currency`, `rate`, dan `rateDate`. `departDate` harus setelah hari ini waktu Jakarta.

Perjalanan pertama memulai masa coba, dalam satu transaksi dengan penyimpanannya.

**Ringkasan:** `{ trip, savings: [{ id, amountIdr, date }], today, targetIdr, savedIdr, savedTodayIdr, plan, membership, readOnly, spending }`. `spending`: batas belanja dan perkiraan dari `calculateSpending` di `src/core/budget.ts`, `{ budget, pace: { cityId, result } }`, atau `null` kalau bukan member. Isinya sama di setiap perjalanan, karena dihitung dari semuanya. `readOnly`: masa member habis dan ini bukan perjalanan tertua, jadi hanya bisa dilihat dan dihapus. Mengubah perjalanan, setoran, atau kursnya dijawab 402 `MEMBER_REQUIRED`. `savings` terbaru dulu. `plan` adalah hasil `calculatePlan` di `src/core/plan.ts`. Jumlah setoran minimal Rp1, dan tanggalnya paling lambat hari ini waktu Jakarta. Setoran atau perjalanan milik orang lain dijawab 404, sama seperti yang tidak ada.

### Catatan

| Rute | Isi | Hasil |
|---|---|---|
| `GET /api/entries?month=2027-01` | | `{ month, entries: [{ id, type, amountIdr, category, note, date }], recurring: [{ id, type, amountIdr, category, note }] }`, catatan terbaru dulu. `recurring` berisi yang berlaku di bulan itu. Tanpa `month`: bulan ini. Tidak pernah dikunci |
| `POST /api/entries` | `{ items: [{ type, amountIdr, category, note, date }] }` | 201 `{ entries }`, urut seperti yang ditulis. Kalau satu salah, tidak ada yang disimpan |
| `PATCH /api/entries/:id` | `{ type, amountIdr, category, note, date }` | `{ entry }` |
| `DELETE /api/entries/:id` | | 204 |
| `POST /api/recurring` | `{ type, amountIdr, category, note }` | 201 `{ recurring }`, berlaku mulai bulan ini |
| `PATCH /api/recurring/:id` | `{ type, amountIdr, category, note }` | `{ recurring }`. Berlaku mulai bulan ini, bulan sebelumnya tetap. `id` bisa berganti |
| `DELETE /api/recurring/:id` | | 204. Bulan sebelumnya tetap |

`type`: `income` atau `expense`. `category`: `food`, `transport`, `shopping`, `bills`, `entertainment`, `health`, `other`. `amountIdr` 1 sampai 1.000.000.000. `date` paling lambat hari ini waktu Jakarta.

Teks `kopi 20rb` dibaca di HP oleh `core/quick-entry.ts`, lalu hasilnya yang dikirim.

### Perjalanan bareng

| Rute | Isi | Hasil |
|---|---|---|
| `POST /api/trips/:id/group` | | `{ code, inviteUrl }` |
| `GET /api/groups/:id/progress` | | `[{ memberId, username, percent, behind, isMe }]` |
| `POST /api/groups/:id/nudge` | `{ memberId }` | 204, atau 429 kalau sudah hari ini |
| `DELETE /api/groups/:id/members/me` | | 204 |

Bergabung tidak punya rute sendiri. Keanggotaan dibuat ketika pesanan `group_join` selesai.

### Pembayaran

| Rute | Isi | Hasil |
|---|---|---|
| `POST /api/orders` | `{ product: "member_30d" }` atau `{ product: "group_join", groupCode }` | 201 `{ orderId, amount }`. 409 `PAYMENTS_CLOSED` kalau `PAYMENTS_ENABLED` bukan `true` |
| `GET /api/orders` | | `{ membership, nextUntil, pending, orders: [{ id, product, amount, paidAt }] }`. Hanya pembayaran yang selesai, terbaru dulu. `nextUntil`: tanggal habis kalau membayar sekarang. `pending`: ada pembayaran yang belum bisa diperiksa ke Pi, jadi user jangan membayar lagi dulu |
| `POST /api/payments/approve` | `{ paymentId }` | 204 |
| `POST /api/payments/complete` | `{ paymentId, txid }` | `{ membership }` atau `{ groupId }` |
| `POST /api/payments/cancel` | `{ paymentId }` | 204 |
| `POST /api/payments/incomplete` | `{ paymentId }` | 204 |

HP memanggil `Pi.createPayment` dengan `amount` dari pesanan dan `metadata: { orderId }`. Memo ditulis di HP dalam bahasa user, dan server tidak memakainya.

`approve` dan `complete` aman dipanggil berulang. Data pembayaran selalu diambil dari Pi. 409 `PAYMENT_MISMATCH` kalau pembayar, arah, jaringan, pesanan, atau jumlahnya tidak cocok, sudah dibatalkan, atau pesanannya sudah terikat ke pembayaran lain. 404 kalau Pi tidak mengenalnya. 502 `PI_UNAVAILABLE` kalau Pi gagal, dan boleh dicoba lagi. Jaringan yang diterima: `Pi Testnet` kalau `APP_ENV` `staging`, `Pi Network` kalau `production`.

**Pembayaran yang terlewat:** kalau Pi sudah menyatakan selesai tetapi kita gagal mencatatnya, Pi tidak melaporkannya lagi. Jadi setiap `POST /api/auth/pi` dan `GET /api/orders` menanyakan ke Pi paling banyak 5 pembayaran terbaru milik user yang belum selesai, lalu memberi haknya sekali. Kalau pemeriksaan ini gagal, login tetap berhasil dan dicoba lagi di login berikutnya.

**Pembayaran yang tidak sampai akhir:** `cancel` dan `incomplete` melakukan hal yang sama. Server bertanya ke Pi apakah user sudah membayar. Kalau sudah, pembayarannya diselesaikan dan haknya diberikan. Kalau belum, dibatalkan di Pi, supaya user bisa membayar lagi. Pembayaran tanpa pesanan kita juga dibatalkan.

Pi melaporkan pembayaran tertunda saat login masih berjalan, ketika sesi belum ada. HP menahannya, lalu mengirimnya ke `incomplete` setelah login selesai. Kalau akunnya dihapus di tengah pembayaran, pesanannya disambungkan ke akun baru milik `uid` Pi yang sama.

## Pi Platform API

Alamat dasar `https://api.minepi.com/v2`. **Terbukti** dari dokumentasi Pi, 27 Desember 2026.

| Panggilan | Header | Kapan |
|---|---|---|
| `GET /me` | `Authorization: Bearer <accessToken user>` | Login |
| `GET /payments/{id}` | `Authorization: Key <PI_NETWORK_API_KEY>` | Sebelum menyetujui, dan saat memulihkan |
| `POST /payments/{id}/approve` | sama | Setelah pesanan cocok |
| `POST /payments/{id}/complete`, isi `{ txid }` | sama | Setelah user membayar |
| `POST /payments/{id}/cancel` | sama | Pembayaran tertunda tanpa transaksi |
| `POST /in_app_notifications/notify`, isi `{ notifications: [{ title, body, user_uid, subroute }] }` | sama | Notifikasi. Maksimal 256 per permintaan dan 48 per user per 24 jam |

## Kurs: Frankfurter

Gratis dan tanpa kunci. **Terbukti** dites 27 Desember 2026.

```text
GET https://api.frankfurter.dev/v2/rates?base=JPY&quotes=IDR
[{"date":"2026-12-27","base":"JPY","quote":"IDR","rate":113.76}]
```

- Minta dengan `base` mata uang asing, bukan `base=IDR`, supaya angkanya tidak kehilangan ketelitian.
- Pakai baris dengan `date` terbaru. Tanggalnya kadang satu hari di depan waktu Jakarta.
- Mata uang yang sudah dites, dan hanya ini yang diterima (`src/currencies.ts`): JPY, KRW, SGD, MYR, THB, HKD, TWD, TRY, AUD, SAR, USD.
- Riwayat: tambahkan `&from=2026-12-01&to=2026-12-27`.

## Harga Pi: CoinGecko

**Terbukti** dites tanpa kunci, 27 Desember 2026.

```text
GET https://api.coingecko.com/api/v3/simple/price?ids=pi-network&vs_currencies=idr,usd&include_last_updated_at=true
{"pi-network":{"idr":1050.04,"usd":0.056953,"last_updated_at":1798364490}}
```

- Diambil server, paling sering sekali per jam, lalu disimpan. HP tidak pernah memanggilnya langsung.
- `last_updated_at` disimpan sebagai `priced_at`. Umur harga dihitung dari sini, bukan dari waktu kita mengambilnya, supaya harga yang berhenti bergerak tidak terlihat baru.
- Wajib mencantumkan sumber, misalnya "Price data by CoinGecko".
- **Belum jelas:** paket gratisnya tidak mencantumkan izin komersial, sedangkan paket berbayarnya mencantumkan. Lihat Q-07.

## Biaya kota: `data/cities.json`

Disusun sendiri. Tidak ada API gratis yang cocok (Numbeo mulai $260 per bulan).

```json
{
  "id": "osaka",
  "name": { "id": "Osaka", "en": "Osaka", "zh": "大阪" },
  "currency": "JPY",
  "dailyCost": { "hemat": 14600, "sedang": 25800 },
  "flightIdrEstimate": null,
  "scope": "city",
  "period": "2026-07/2026-09",
  "notes": ["perNight"],
  "sources": [{ "label": "", "url": "", "readOn": "2026-12-27", "licence": { "label": "", "url": "" } }]
}
```

| Bagian | Isi |
|---|---|
| `name` | Satu nama untuk setiap bahasa di `src/i18n/` (contoh di atas dipendekkan) |
| `dailyCost.sedang` | Selalu ada |
| `dailyCost.hemat` | `null` kalau sumbernya tidak memisahkan jenis belanja. Pilihannya disembunyikan |
| `flightIdrEstimate` | `null` untuk semua kota saat ini. User mengisi harga tiketnya sendiri |
| `scope` | `city`, atau `country` kalau hanya ada rata-rata negara |
| `period` | Masa datanya: tahun, atau bulan awal dan akhir |
| `notes` | Kode catatan. Teksnya di `city.note.*` |

Cara menghitungnya ada di [file 08](08-calculation-rules.md), bagian 10.

Kota yang ada: Tokyo, Osaka, Singapura, Hong Kong, Taipei, Sydney. **Kota tanpa sumber tidak boleh tampil.** Yang ditunda, semuanya soal izin memakai data, bisa diisi lewat "Kota lain" (T-55):

| Kota | Kenapa ditunda |
|---|---|
| Bangkok | Angkanya ada di Kementerian Pariwisata Thailand (2025: ฿4.865 per hari), tetapi izin pakainya belum bisa dipastikan |
| Seoul | Laporan resminya melarang pemakaian komersial dan perubahan |
| Kuala Lumpur | Buku statistiknya melarang pemakaian tanpa izin tertulis |
| Istanbul | Syarat pemakaian TurkStat belum bisa dibaca |

**Wajib di layar yang menampilkan angka ini (T-24):** nama dan tautan sumber, tanggal baca, tautan lisensi, catatan dari `notes`, dan teks `city.adapted`. Ini syarat lisensinya. Tautan dibuka di jendela baru.

Jangan memakai BudgetYourTrip: syaratnya melarang pengambilan otomatis dan pemakaian komersial.

## Database

Kolom bertanda 🔒 dienkripsi dengan AES-256-GCM. Setiap nilai terikat ke baris dan kolomnya, jadi tidak bisa dibaca kalau dipindah. Tabel dan kolom dibuat bersama tugas yang memakainya: `city_name` di T-55, `alert_base_target` di T-52, `group_id` (juga di `orders`) dan `paid_via_group` di T-60.

| Tabel | Kolom penting |
|---|---|
| `users` | `id`, `pi_uid` (unik), `username`, `locale`, `home_currency` (IDR), `notifications`, `trial_started_at`, `member_until`, `created_at` |
| `trial_claims` | `uid_hmac` (unik), `trial_started_at`. Tetap ada setelah akun dihapus (D-24) |
| `trips` | `id`, `user_id`, `city_id`, `city_name`, `currency`, `depart_date`, `days`, `daily_cost_foreign`, `flight_idr` 🔒, `other_idr` 🔒, `buffer_pct`, `capacity_idr` 🔒, `opening_saved_idr` 🔒, `pi_amount` 🔒, `rate_used`, `rate_date`, `alert_base_target` 🔒, `group_id`, `paid_via_group`, `created_at` |
| `savings` | `id`, `trip_id`, `amount_idr` 🔒, `date` |
| `entries` | `id`, `user_id`, `type` (`income`/`expense`), `amount_idr` 🔒, `category`, `note` 🔒, `date`, `created_at` |
| `recurring` | `id`, `user_id`, `type`, `amount_idr` 🔒, `category`, `note` 🔒, `start_month`, `end_month` (bulan terakhir yang dihitung, kosong kalau masih berjalan), `created_at` |
| `groups` | `id`, `code` (unik), `owner_id`, `city_id`, `depart_date`, `created_at` |
| `group_members` | `group_id`, `user_id`, `trip_id`, `start_percent`, `joined_at` |
| `nudges` | `group_id`, `from_user`, `to_user`, `date` (unik bersama) |
| `orders` | `id`, `user_id`, `product`, `amount_pi`, `group_id`, `status`, `created_at`, `completed_at` |
| `payments` | `payment_id` (unik), `order_id` (unik, satu pesanan satu pembayaran), `txid`, `network`, `status`, `raw` (jawaban Pi tanpa `user_uid`), `updated_at` |
| `fx_rates` | `base`, `quote`, `date` (unik bersama), `rate`, `fetched_at` |
| `pi_prices` | `fetched_at` (unik), `priced_at`, `idr`, `usd` |
| `job_runs` | `job`, `date` (unik bersama), `status`, `detail`, `started_at`, `finished_at` |
| `rate_limits` | `key` (unik), `started_at`, `count`. Alamat jaringan disimpan sebagai HMAC, dan baris yang lebih dari 10 menit dihapus saat ada percobaan berikutnya |
| `notifications` | `user_id`, `kind`, `date` (unik bersama), `sent_at` |

Karena jumlah uang dienkripsi, penjumlahan dilakukan di kode, bukan di SQL. Untuk satu user datanya kecil, jadi ini cukup.

Saat akun dihapus: semua baris milik user dihapus, kecuali `orders`, `payments`, dan `trial_claims`. Pada `orders`, `user_id` dikosongkan. `payments` tidak pernah menyimpan `user_uid`.
