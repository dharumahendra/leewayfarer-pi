# Dokumen pengembangan Leewayfarer

Folder ini adalah panduan kerja untuk membangun Leewayfarer, peserta Pi Next Hackathon. Semua keputusan produk, kebutuhan, desain teknis, dan rencana kerja ada di sini.

**Produk dalam satu kalimat:** pilih kota dan tanggal berangkat, lalu Leewayfarer menghitung berapa yang harus disisihkan hari ini, mengikuti kurs terbaru, supaya kamu benar-benar berangkat.

| | |
|---|---|
| Batas submit | Rabu, 6 Januari 2027, 14:59 WIB |
| Target submit kita | Selasa, 5 Januari 2027, malam |
| Bentuk | Aplikasi web di dalam Pi Browser, bisa diintip dari browser biasa lewat PiNet |
| Deploy | Vercel, Neon Postgres, dan Vercel Cron ([hosting.md](hosting.md)) |
| Status | Kode dimulai 27 Desember. Posisi terakhir di [PROGRESS.md](PROGRESS.md) |

## Nama aplikasi

**Leewayfarer**, gabungan dua kata Inggris:

- *Leeway*: di pelayaran, pergeseran kapal karena tertiup angin. Dalam bahasa sehari-hari, ruang gerak atau kelonggaran.
- *Wayfarer*: pengembara.

Kurs adalah anginnya, dan aplikasi mengoreksi arah setiap hari. Batas belanja harian adalah ruang geraknya.

| Dipakai untuk | Penulisan |
|---|---|
| Nama yang dilihat user | `Leewayfarer` |
| Domain, repo, dan database | `leewayfarer` |

## Urutan baca

Baca lima file ini dulu, berurutan:

1. [01-product.md](01-product.md): apa yang dibangun, untuk siapa, dan apa yang tidak dibangun.
2. [02-use-cases.md](02-use-cases.md): apa yang dilakukan user, langkah demi langkah.
3. [06-architecture.md](06-architecture.md): teknologi dan bagian-bagiannya.
4. [09-pi-development-guide.md](09-pi-development-guide.md): cara mengembangkan aplikasi Pi. Wajib sebelum menyentuh login atau pembayaran.
5. [12-plan.md](12-plan.md): dikerjakan dalam urutan apa, sampai tanggal berapa.

Sisanya dibuka saat perlu:

| File | Isi |
|---|---|
| [03-srs.md](03-srs.md) | Spesifikasi kebutuhan: ruang lingkup, batasan, asumsi, dan peta kebutuhan |
| [04-functional-requirements.md](04-functional-requirements.md) | Yang harus bisa dilakukan aplikasi, dengan syarat lulus |
| [05-non-functional-requirements.md](05-non-functional-requirements.md) | Kecepatan, keamanan, privasi, kemudahan pakai |
| [07-interfaces.md](07-interfaces.md) | Alamat API kita, API luar, dan isi database |
| [08-calculation-rules.md](08-calculation-rules.md) | Semua rumus, dengan contoh angka |
| [10-screens.md](10-screens.md) | Rancangan setiap layar |
| [11-testing-and-security.md](11-testing-and-security.md) | Cara menguji dan daftar ancaman |
| [13-team-workflow.md](13-team-workflow.md) | Aturan repo dan pembagian kerja |
| [14-submission.md](14-submission.md) | Syarat submit, naskah video, deskripsi bahasa Inggris |
| [15-decisions-and-questions.md](15-decisions-and-questions.md) | Keputusan dan pertanyaan yang masih terbuka |
| [16-design-brief.md](16-design-brief.md) | Bahan desain UI/UX untuk Pencil: halaman, fitur, keadaan, notifikasi, dan daftar gambar |
| [hosting.md](hosting.md) | Apa di-deploy di mana, langkah, dan biaya |
| [keys.md](keys.md) | Daftar kunci rahasia dan tempat menyimpannya |
| [runbook.md](runbook.md) | Yang dilakukan saat ada masalah |
| [privacy-policy.md](privacy-policy.md) | Draf kebijakan privasi, bahasa Inggris |
| [PROGRESS.md](PROGRESS.md) | Papan kemajuan |

## Lima aturan

1. **Aplikasi hanya menghitung.** Tidak menyimpan uang, tidak menyimpan Pi, tidak memberi saran investasi.
2. **Satu sumber rumus.** Semua hitungan ada di satu modul dan mengikuti [08-calculation-rules.md](08-calculation-rules.md).
3. **Fitur baru terbuka hanya setelah server memastikan pembayaran selesai.** Jangan pernah percaya layar user.
4. **Kunci rahasia tidak pernah masuk repo, chat, atau video.**
5. **Fitur dibekukan 2 Januari malam.** Setelah itu hanya perbaikan, video, dan dokumen submit.

## Tanda yang dipakai

| Tanda | Arti |
|---|---|
| **Terbukti** | Dibaca di dokumentasi resmi atau dites langsung, dengan tanggal |
| **Belum terbukti** | Dugaan yang masuk akal. Ada tugas untuk membuktikannya |
| **Angka awal** | Tebakan untuk memulai. Boleh diubah setelah dicoba |
| `UC-01` | Use case, di file 02 |
| `FR-PLN-01` | Kebutuhan fungsional, di file 04 |
| `NFR-SEC-01` | Kebutuhan non-fungsional, di file 05 |
| `T-01` | Tugas, di file 12 |
| `D-01`, `Q-01` | Keputusan dan pertanyaan, di file 15 |
