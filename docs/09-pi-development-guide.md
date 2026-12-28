# 09. Panduan mengembangkan aplikasi Pi

Dirangkum dari dokumentasi resmi pada 27 Desember 2026. Daftar sumber ada di bagian akhir. Kalau dokumentasi Pi berbeda dengan file ini, ikuti dokumentasi Pi dan perbaiki file ini.

## 1. Cara kerja aplikasi Pi

Aplikasi Pi adalah aplikasi web biasa yang dibuka di Pi Browser. Ada dua bagian, dan dua-duanya wajib:

- **Tampilan** memuat `pi-sdk.js` untuk login dan membuka pembayaran.
- **Server** memeriksa identitas dan menyelesaikan pembayaran lewat Platform API dengan kunci rahasia.

Tampilan hanya bisa *memulai*. Keputusan selalu di server.

## 2. Persiapan akun

| # | Langkah | Di mana |
|---|---|---|
| 1 | Pasang aplikasi **Pi** dan **Pi Browser** di HP, daftar, lalu verifikasi email (wajib sebelum mendaftarkan aplikasi) | HP |
| 2 | Mulai KYC. Akun dengan kurang dari 30 sesi mining punya jalur Fast Track di Pi Wallet | HP |
| 3 | Setiap anggota tim daftar hackathon | [Halaman pendaftaran](https://developers.minepi.com/hackathon/register), pindai kode QR dengan HP |
| 4 | Sambungkan Claude Code ke Pi (bagian 3) | Laptop |

KYC developer wajib sebelum aplikasi bisa masuk daftar Ecosystem. Belum jelas apakah Fast Track cukup untuk syarat ini (Q-04).

## 3. Menyambungkan Claude Code ke Pi

Pi menyediakan server MCP resmi. Claude bisa mendaftarkan aplikasi, mengatur alamat, dan memeriksa domain.

```bash
claude mcp add --transport http pi-developers https://developers.minepi.com/mcp
```

Setelah itu, di folder proyek, beri perintah ini ke Claude:

```text
Read https://developers.minepi.com/agents.md and follow its instructions to onboard this app to Pi Network.
```

Yang perlu diingat:

- Pertama kali dipakai, browser terbuka untuk login Pi. Kalau alatnya belum muncul, tutup Claude Code sepenuhnya lalu buka lagi.
- Menyetujui sambungan ini berarti menerima Pi Developer Terms. Baca dulu.
- Claude harus bertanya sebelum mendaftarkan aplikasi, menambah alamat, mengatur dompet, atau mengajukan peninjauan.
- **Jangan pernah menempelkan kunci API, seed, atau passphrase ke chat.**
- Hasilnya disimpan di `.pi-onboard.json`. Isinya ID aplikasi, bukan rahasia.

## 4. Dua aplikasi: Staging dan Production

| | Staging (Testnet) | Production (Mainnet) |
|---|---|---|
| Pi | Test Pi, tidak bernilai | Pi asli |
| Dicoba di | Sandbox di laptop, lalu Pi Browser | Pi Browser saja |
| Masuk daftar Ecosystem | Tidak bisa | Bisa, setelah ditinjau |
| Dompet aplikasi | Dibuat sendiri | Diajukan, menunggu persetujuan tim Pi |

- **Jaringan tidak bisa diganti setelah aplikasi dibuat.** Staging tidak bisa berubah menjadi Production.
- Domainnya harus berbeda.
- Yang dilombakan adalah aplikasi Production, jadi buat keduanya sejak hari pertama. Saat membuat Production, sertakan ID Staging supaya logo dan isiannya ikut disalin.

Status di konsol: **Draft → Deployed → Listed**. Staging berhenti di Deployed.

## 5. Header yang wajib benar

Aplikasi dimuat di dalam bingkai oleh Pi. Header yang salah membuat layar kosong.

```text
Content-Security-Policy: frame-ancestors 'self' https://*.pinet.com https://*.minepi.com; connect-src 'self' https://socialchain.app
```

- **Jangan** mengirim `X-Frame-Options`.
- Jangan memakai tanda bintang untuk semua alamat.
- `https://socialchain.app` dipakai oleh SDK Pi.

Karena di dalam bingkai, iPhone memblokir cookie dan bisa menghapus penyimpanan lokal. Jadi sesi dikirim lewat header dan data disimpan di server.

## 6. Memuat SDK

```html
<script src="https://sdk.minepi.com/pi-sdk.js"></script>
```

```ts
window.Pi.init({ version: '2.0', sandbox: process.env.NEXT_PUBLIC_PI_SANDBOX === 'true' })
```

- Skrip wajib ada di semua lingkungan. Pi Browser tidak menyediakannya sendiri.
- `sandbox: true` hanya untuk Sandbox di laptop. `false` di Production.
- Untuk Staging yang sudah di-deploy dan dibuka di Pi Browser, nilainya `false`. **Terbukti** 27 Desember 2026 di iPhone.
- Jangan memakai pustaka pembungkus sebagai pengganti SDK.

## 7. Login

```ts
const { accessToken } = await window.Pi.authenticate(
  ['username', 'payments'],
  onIncompletePayment,
)
// kirim accessToken ke POST /api/auth/pi
```

| Aturan | Alasan |
|---|---|
| Panggil **hanya setelah user menekan tombol** | Pengunjung dari browser biasa terblokir tepat saat fungsi ini dipanggil |
| Minta izin sesempit mungkin | `in_app_notifications` baru diminta saat user menyalakan notifikasi |
| Data user dari fungsi ini hanya untuk tampilan | Bisa dipalsukan. Server bertanya ke `GET /v2/me` |
| Pakai `uid` sebagai kunci akun | Username hanya untuk ditampilkan |

`uid` berbeda untuk setiap aplikasi, jadi user di Staging tidak sama dengan di Production. `uid` juga **berubah kalau user mencabut izin aplikasi**. Cara memulihkannya ada di [runbook.md](runbook.md).

Status KYC user tidak diberikan ke aplikasi.

## 8. Pembayaran

```ts
window.Pi.createPayment(
  { amount: 10, memo: '30-day membership', metadata: { orderId } },
  {
    onReadyForServerApproval: (paymentId) => post('/api/payments/approve', { paymentId }),
    onReadyForServerCompletion: (paymentId, txid) => post('/api/payments/complete', { paymentId, txid }),
    onCancel: (paymentId) => post('/api/payments/cancel', { paymentId }),
    onError: (error, payment) => showPaymentError(error, payment),
  },
)
```

**Yang dilakukan server saat menyetujui:**

1. Ambil pembayaran dari Pi dengan `GET /v2/payments/{id}`.
2. Pastikan: arahnya `user_to_app`, `metadata.orderId` ada di database, `user_uid` pemilik pesanan, `amount` sama persis, jaringannya benar, dan belum dibatalkan.
3. Baru panggil `approve`.

**Yang dilakukan server saat menyelesaikan:**

1. Panggil `complete` dengan `txid`.
2. Hanya kalau jawabannya 200: ubah pesanan menjadi `completed` dan beri hak user dalam satu transaksi database.
3. Kalau Pi menjawab error, ambil ulang data pembayarannya. Kalau di sana sudah selesai, beri hak **sekali**.

**Yang sering terlewat:**

- Pi memanggil ulang setiap sekitar 10 detik kalau gagal. Semua rute harus aman dipanggil berkali-kali.
- Pembayaran yang belum tuntas menghalangi pembayaran baru. `onIncompletePayment` muncul saat login, ketika sesi kita belum ada. `client/pi.ts` menahannya sampai login selesai.
- Kunci API saja tidak cukup. Tanpa dompet aplikasi muncul pesan "App Wallet Misconfigured".
- Pi tidak bisa dikembalikan ke user di Production. Tulis ini sebelum tombol bayar.
- Untuk menerima pembayaran, seed dompet **tidak** diperlukan di server. Jangan menyimpannya di sana.

## 9. Dompet aplikasi

| | Staging | Production |
|---|---|---|
| Membuat | Buka tautan `wallet_setup_url` dari Claude atau konsol | Buat pasangan kunci di langkah "Connect App Wallet", lalu ajukan **Incoming Multisig Wallet** |
| Waktu | Langsung | Ditinjau tim Pi, tanpa jadwal pasti |

**Ajukan dompet Production di hari pertama.** Kalau belum disetujui sampai 5 Januari, pakai rencana cadangan di [14-submission.md](14-submission.md).

Kunci pribadi dompet tidak bisa dipulihkan. Simpan sesuai [keys.md](keys.md).

## 10. Domain dan PiNet

1. Deploy ke alamat HTTPS publik.
2. Masukkan alamatnya di konsol (`frontend_url`).
3. Pasang kunci validasi di `/validation-key.txt` dan biarkan selamanya. Kita menyajikannya dari variabel `PI_VALIDATION_KEY`, supaya tidak masuk repo.
4. Verifikasi. Setelah berhasil, muncul `pi_url`, yaitu alamat `https://<nama>.pinet.com`.

Dua halaman resmi berbeda soal PiNet. Halaman lama menulis aplikasi harus masuk daftar Ecosystem dulu. Panduan agen yang lebih baru memberikan alamatnya tepat setelah domain terverifikasi, termasuk untuk Staging. Dibuktikan di T-11.

**Syarat supaya PiNet berguna:** layar pertama berisi sesuatu tanpa login. Halaman depan yang hanya berisi tombol masuk tidak memenuhi.

## 11. Sandbox

Sandbox membuka server lokal di laptop seolah-olah di Pi Browser.

1. Jalankan aplikasi di `http://localhost:3000`.
2. Pastikan `development_url` di konsol sama dengan alamat itu. Jangan diisi alamat publik.
3. Buka `sandbox_url`.
4. Muncul kode. Di aplikasi Pi, buka **Pi Utilities → Authorize Sandbox**, lalu masukkan kodenya.

Test Pi didapat dari faucet di dompet Testnet.

## 12. Notifikasi dan berbagi

- Notifikasi dikirim dari server. `subroute` harus diawali `/` dan membuka halaman di dalam aplikasi.
- Batasnya 48 per user per 24 jam. Batas kita sendiri satu otomatis per hari.
- Notifikasi bisa saja tidak sampai. Jangan jadikan satu-satunya cara menyampaikan hal penting.
- Berbagi undangan: `Pi.openShareDialog(judul, pesan)`.

## 13. Aturan listing

Juri menilai kesesuaian dengan daftar ini, walaupun peninjauannya belum selesai.

- [ ] Semua tombol berfungsi dan tampilannya rapi
- [ ] KYC developer selesai
- [ ] Nama dan domain tidak diawali "pi"
- [ ] Logo sendiri, 1024 × 1024 piksel, PNG atau JPG, tanpa logo Pi
- [ ] Warna utama bukan ungu dan kuning khas Pi
- [ ] Login hanya dengan Pi
- [ ] Semua transaksi dalam Pi
- [ ] Tidak mengirim user ke situs lain
- [ ] Data yang diminta hanya yang diperlukan
- [ ] Kategori, bahasa, tangkapan layar, dan subjudul terisi di halaman listing

Untuk menyebut Pi: "This app works on the Pi Network." boleh. Memberi nama "Pi Leewayfarer" tidak boleh.

Tautan sumber CoinGecko mengarah ke situs luar. Tampilkan kecil di dekat harga, dan tanyakan ke Pi kalau dipermasalahkan (Q-12).

## 14. Kesalahan yang paling sering

| Kesalahan | Akibat |
|---|---|
| Skrip SDK tidak dipasang | `window.Pi` tidak ada |
| `Pi.init` belum dipanggil | Semua fungsi gagal |
| Memercayai data user dari layar | Akun bisa dipalsukan |
| Membuka fitur sebelum `complete` berhasil | Orang mendapat member tanpa membayar |
| Alamat rute di tampilan berbeda dengan di server | Pembayaran macet |
| Kunci dikirim sebagai `Bearer`, bukan `Key` | Pi menolak |
| `sandbox: true` tertinggal di Production | Login dan bayar gagal untuk semua user |
| Membuat kunci API baru saat aplikasi berjalan | Kunci lama langsung mati |

## Sumber

- Panduan agen: https://developers.minepi.com/agents dan https://developers.minepi.com/agents.md
- Mulai: https://developers.minepi.com/docs/build-first-app/GettingStarted
- Daftar aplikasi: https://developers.minepi.com/docs/build-first-app/RegisterApp
- Sandbox: https://developers.minepi.com/docs/build-first-app/Sandbox
- Batasan Pi Browser: https://developers.minepi.com/docs/build-first-app/PiBrowserConstraints
- Production: https://developers.minepi.com/docs/build-first-app/Production
- Peluncuran dan dompet: https://developers.minepi.com/docs/build-first-app/Launch
- Aturan listing: https://developers.minepi.com/docs/build-first-app/MainnetListing
- PiNet: https://developers.minepi.com/docs/build-first-app/PiNet
- SDK: https://developers.minepi.com/docs/api-reference/SdkReference
- Platform API: https://developers.minepi.com/docs/api-reference/PlatformAPI
- Alur pembayaran: https://developers.minepi.com/docs/accept-payment/DevPayFlow
- Kesalahan umum: https://developers.minepi.com/docs/troubleshooting/CommonMistakes
- Merek: https://minepi.com/pi-trademark-guidelines/
- Contoh kode resmi: https://github.com/pi-apps/demo
- Penyimpanan di iPhone: https://webkit.org/tracking-prevention/
- Hackathon: https://minepi.com/pi-next/
