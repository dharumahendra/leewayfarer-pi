# 14. Submit ke Pi Next

Halaman resmi: https://minepi.com/pi-next/. Halaman submit: https://developers.minepi.com/hackathon.

**Syarat tombol submit, dibaca di konsol 27 Desember 2026:** aplikasi Production sudah di-deploy, listing-nya sudah diajukan untuk ditinjau (belum perlu disetujui), dan tautan video sudah disimpan. Tautan video masih bisa diganti sampai batas waktu.

Dari aturan lomba: peserta berusia di atas 18 tahun, satu akun Pi per orang, dan karya asli yang belum pernah memenangkan hadiah. Lisensi PiOS dianjurkan, tidak wajib.

## Yang dikirim

- [ ] Semua anggota sudah terdaftar di tab Hackathon
- [ ] Aplikasi Production di konsol Pi
- [ ] Video umum, maksimal 3 menit
- [ ] Daftar anggota tim
- [ ] Nama dan deskripsi bahasa Inggris
- [ ] Gambar pratinjau
- [ ] Logo sesuai pedoman merek Pi
- [ ] Integrasi PiNet
- [ ] Kebijakan privasi

Satu anggota mengirim. Batas maksimal 3 aplikasi, kita kirim 1.

## Kaitan dengan penilaian

Bobotnya tidak diumumkan. Kalimat kunci dari penyelenggara: *"Judges will look at what your app offers users and whether they come back."*

| Kriteria | Jawaban kita | Bukti yang ditunjukkan |
|---|---|---|
| Sesuai aturan listing | Login dan bayar hanya dengan Pi, tanpa tautan pemesanan, data seperlunya | Daftar periksa di file 09 |
| Kegunaan Pi dan kebutuhan komunitas | Pi menjadi tambahan nyata untuk mimpi yang dekat, dan membayar rencana otomatis | Bonus Pi, member, dan perjalanan bareng di video |
| Kelengkapan dan inovasi teknis | Target yang bergerak mengikuti kurs | Kurs dua hari berbeda untuk perjalanan yang sama |
| Tampilan dan kemudahan | Target terlihat tanpa login dan tanpa mengetik | 20 detik pertama video |
| Kegunaan jangka panjang | Dipakai harian selama berbulan-bulan sampai berangkat | Setoran, catatan, pengingat |
| Keunikan | Kami belum menemukan aplikasi Pi lain dengan target yang mengikuti kurs | Satu kalimat, tanpa menjelekkan aplikasi lain |

## Kalau dompet Production belum disetujui

1. Di Production, tombol bayar diganti keterangan "Payments open after Pi approves our app wallet". Masa coba tetap berjalan, jadi juri bisa mencoba semua isi member.
2. Di video, alur bayar direkam dari Staging, dan ditulis jelas "Test Pi on Testnet".
3. Pengajuan dompet disebut apa adanya di deskripsi kalau ada kolomnya.

**Jangan pernah menampilkan pembayaran Test Pi seolah-olah Pi asli.**

## Naskah video (bahasa Inggris, sekitar 2 menit 30 detik)

| Waktu | Gambar | Narasi |
|---|---|---|
| 0:00–0:15 | Kurs yen bergerak, target lama tetap | "You save ten million rupiah for Osaka. By the time you get there, the yen has moved, and it is not enough." |
| 0:15–0:45 | S-01, tanpa login | "Leewayfarer keeps your target honest. Pick a city, a date, and what you can save per day. You see the real number right away, before signing in." |
| 0:45–1:10 | S-02, setoran | "Every day it answers one question: how much should I put aside today? Your money stays in your own account. We only do the math." |
| 1:10–1:30 | S-03, catatan, "12 hari lebih lambat" | "Type what you spent in one line. Instead of a red chart, you see what it means: you will leave twelve days later." |
| 1:30–1:50 | Kotak bonus Pi | "Have Pi? See how many days sooner it could get you there. Your plan never depends on the price of Pi." |
| 1:50–2:10 | Pembayaran member | "Thirty days of automatic planning is paid in Pi: a new target every day, a daily spending limit, and an alert when the rate jumps." |
| 2:10–2:25 | S-07 | "Going with friends? Each one joins with one Pi. Everyone sees progress in percent, never in money." |
| 2:25–2:35 | Logo dan alamat | "Leewayfarer. Know what today costs you, and when you leave." |

Aturan rekaman: aplikasi sungguhan, bukan gambar desain. Akun dan angka contoh, bukan data orang asli. Tidak ada notifikasi pribadi atau kunci di layar.

## Deskripsi (bahasa Inggris)

**Pendek:**
> A travel savings planner whose target follows the exchange rate every day.

**Panjang:**
> Leewayfarer helps people save for a trip abroad. Pick a city, a departure date, and how much you can save per day. The app works out the full cost in your own currency and updates it as the exchange rate moves, then tells you how much to put aside today.
>
> Log spending in one line, and see it as time: "at this pace, you leave 12 days later". If you hold Pi, see how many days sooner it could get you there. This is an estimate, and your plan never depends on it.
>
> Pi is used for sign-in, for a 30-day membership that recalculates the plan every day, and for joining a shared trip with friends, who see each other's progress in percent only.
>
> Leewayfarer does not hold money or Pi, and does not give investment advice.

Sesuaikan dengan fitur yang benar-benar jadi. **Hapus kalimat tentang fitur yang dibuang.**

## Gambar pratinjau

| No | Layar | Tulisan |
|---|---|---|
| 1 | S-01 | "Your target follows the exchange rate" |
| 2 | S-02 | "Know what to save today" |
| 3 | S-03 | "One line is enough" |
| 4 | Bonus Pi | "See how your Pi could help" |
| 5 | S-07 | "Go together, share only the percent" |

Ukuran yang diminta dicek di halaman listing.

## Sesudah submit

- Jangan mengubah hal besar di Production sampai pengumuman.
- Pantau `/api/health` setiap hari.
- Catat jumlah orang yang kembali, karena penghargaan komunitas menilainya.
