---
sdk: docker
app_port: 5000
---

# Downloader vidio

Website pengunduh video multi-platform berbasis Flask dan `yt-dlp`. Tempel link, lihat info videonya, pilih format dan kualitas, lalu unduh. Progresnya kelihatan langsung di halaman.

## Menjalankan

Butuh Python 3, `yt-dlp`, dan `ffmpeg` (untuk menggabungkan video+audio serta konversi MP3).

```bash
pip install -r requirements.txt
chmod +x jalankan.sh
./jalankan.sh
```

Buka `http://localhost:5000` di browser. Kalau dijalankan di HP Termux, alamatnya tetap `localhost:5000` selama browser dan server di perangkat yang sama. Untuk diakses dari perangkat lain, ganti `host` di `app.py` sesuai IP jaringan.

## Yang bisa dipilih

- **Kualitas terbaik** — otomatis mengambil video dan audio terbaik sampai 1080p.
- **MP4 / WebM 360p sampai 1080p** — format yang sudah berisi video dan audio sekaligus.
- **MP4 HD** — video resolusi tinggi digabung dengan audio terbaik lewat ffmpeg.
- **MP3 192 kbps** dan **M4A original** — audio saja.

Format yang ditampilkan disusun dari data asli tiap video, jadi yang muncul bergantung pada apa yang disediakan situs sumber.

## Catatan

- File masuk ke folder `downloads/` dan otomatis dibersihkan setelah 3 jam.
- Maksimal dua unduhan berjalan bersamaan; sisanya antre.
- Link bertipe playlist diambil satu videonya saja.
- Video private atau yang butuh login biasanya gagal. Itu batasan dari situs sumber, bukan bug.
- Pakai untuk konten yang kamu miliki atau yang memang boleh diunduh.

## Struktur

```
app.py                 backend Flask + yt-dlp
templates/index.html   tampilan utama
static/style.css       gaya visual
static/app.js          logika front-end dan polling progres
downloads/             hasil unduhan (dibuat otomatis)
```
