# Leewayfarer

Perencana tabungan ke luar negeri di Pi Network, untuk Pi Next Hackathon. Batas submit 6 Januari 2027, 14:59 WIB.

## Mulai dari sini

1. Baca `docs/README.md`, lalu `docs/PROGRESS.md` untuk melihat posisi terakhir.
2. Sebelum mengerjakan tugas, baca baris tugasnya di `docs/12-plan.md` dan kebutuhannya di `docs/04-functional-requirements.md`.
3. Sebelum menyentuh login, pembayaran, atau header, baca `docs/09-pi-development-guide.md`.

## Aturan

- Aplikasi hanya menghitung. Jangan membuat fitur yang menyimpan uang atau Pi, memberi saran investasi, atau membayar user.
- Rumus hanya di `src/core/` dan mengikuti `docs/08-calculation-rules.md`. Setiap rumus punya tes.
- Hak user diberikan hanya setelah `complete` dari Pi berhasil di server. Rute pembayaran harus aman dipanggil berulang.
- `Pi.authenticate` hanya dipanggil setelah user menekan tombol.
- Bonus Pi tidak pernah mengurangi target, dan selalu disertai peringatan perkiraan.
- Anggota grup hanya menerima persentase, tidak pernah rupiah.
- Setiap teks ada di semua file bahasa di `src/i18n/` (10 bahasa, D-26).
- Ubah `docs/07-interfaces.md` sebelum mengubah bentuk API.
- Setelah 2 Januari 2027 malam: hanya perbaikan, tanpa fitur baru.

## Tanyakan dulu ke orang

Mendaftarkan atau menerbitkan aplikasi di Pi, mengatur dompet, membayar, membeli domain, mengirim form, mengundang user, dan memposting.

Jangan meminta, menampilkan, menulis ke log, atau meng-commit kunci API, seed, passphrase, atau `validation_key`.

## Bahasa

Bicara dengan tim dalam bahasa Indonesia yang sederhana. Kode dan commit dalam bahasa Inggris. Teks submit dalam bahasa Inggris.
