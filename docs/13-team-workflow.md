# 13. Cara kerja tim

## Pembagian

Dikerjakan satu orang (D-23), jadi semua peran dipegang orang yang sama.

| Peran | Memegang | Tugas | Orang |
|---|---|---|---|
| Server | `src/server/`, `src/app/api/`, `scripts/`, Railway | T-10, 11, 13, 22, 30, 31, 35, 40 s.d. 42, 52, 53, 80 | |
| Tampilan | `src/app/` selain `api`, `src/client/`, `src/i18n/` | T-12, 23 s.d. 25, 32 s.d. 34, 43, 54, 55, 60 s.d. 63 | |
| Hitungan | `src/core/`, `tests/` | T-20, 50, 51 | |
| Isi dan submit | `docs/`, `data/`, konsol Pi | T-01 s.d. 05, 14, 15, 21, 70 s.d. 75, 81 s.d. 84 | |

## Repo

- `main` untuk Production, `staging` untuk Staging. Keduanya harus selalu lolos tes.
- Cabang kerja: `t41-approve-complete`, yaitu nomor tugas lalu nama pendek.
- Satu cabang untuk satu tugas. Judul PR diawali nomor tugas.
- Perubahan di `src/server/payments.ts` dan `src/server/pi.ts` dibaca satu orang lain sebelum digabung, karena menyangkut Pi milik user.
- Perubahan bentuk API dimulai dari [07-interfaces.md](07-interfaces.md), baru kodenya.

## Yang diperiksa otomatis di GitHub

Tipe, lint, tes hitungan, tes API, build, dan pencarian pola kunci rahasia. Kode tidak digabung kalau salah satu gagal.

## Selesai artinya

1. Syarat lulus kebutuhannya terpenuhi.
2. Ada tes untuk hitungan dan pembayaran.
3. Sudah dibuka di HP, bukan hanya di laptop.
4. Teksnya ada di semua bahasa (D-26).
5. Dokumennya diperbarui.
6. Dicentang di [PROGRESS.md](PROGRESS.md).

## Bekerja dengan Claude

- `CLAUDE.md` di akar repo dibaca otomatis di setiap sesi.
- Beri satu tugas per sesi, sebut nomornya. Contoh: "Kerjakan T-20 sesuai docs/08-calculation-rules.md."
- **Yang harus ditanyakan dulu ke orang:** mengirim form, mendaftarkan aplikasi di Pi, membayar, membeli domain, menerbitkan aplikasi, mengundang user, dan memposting.
- Kunci rahasia tidak pernah ditempel di chat.

## Bahasa

| Hal | Bahasa |
|---|---|
| Dokumen dan obrolan tim | Indonesia |
| Kode, nama cabang, pesan commit | Inggris |
| Aplikasi | 10 bahasa (D-26) |
| Video, deskripsi, dan submit | Inggris |
