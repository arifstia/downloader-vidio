---
sdk: docker
app_port: 5000
---

# Downloader vidio

**Link final:** https://downloader-vidio.onrender.com

Website pengunduh video multi-platform berbasis Flask dan `yt-dlp`. Tempel link, lihat info videonya, pilih format dan kualitas, lalu unduh. Progresnya kelihatan langsung di halaman.

Akses produksi dilindungi PIN lewat environment variable `APP_PIN` di Render.

## Fitur

- **Kualitas terbaik** — otomatis mengambil video dan audio terbaik sampai 1080p.
- **MP4 / WebM 360p sampai 1080p** — format yang sudah berisi video dan audio sekaligus.
- **MP4 HD** — video resolusi tinggi digabung dengan audio terbaik lewat ffmpeg.
- **MP3 192 kbps** dan **M4A original** — audio saja.
- Progress unduhan, pembatalan, dan tombol simpan file langsung dari browser.

Format yang ditampilkan disusun dari data asli tiap video, jadi yang muncul bergantung pada apa yang disediakan situs sumber.

## Link final

https://downloader-vidio.onrender.com

## Menjalankan lokal

Butuh Python 3, `yt-dlp`, dan `ffmpeg` (untuk menggabungkan video+audio serta konversi MP3).

```bash
pip install -r requirements.txt
chmod +x jalankan.sh
./jalankan.sh
```

Buka `http://localhost:5000` di browser. Kalau dijalankan di HP Termux, alamatnya tetap `localhost:5000` selama browser dan server di perangkat yang sama. Untuk diakses dari perangkat lain, ganti `host` di `app.py` sesuai IP jaringan.

Kalau mau memasang PIN lokal:

```bash
APP_PIN=pin_kamu ./jalankan.sh
```

## Deploy

`render.yaml` sudah menyiapkan Render Blueprint berbasis Docker. File `Dockerfile` memasang ffmpeg, sedangkan gunicorn dipakai sebagai server produksi.

1. Push repo ke GitHub.
2. Di Render: **New → Blueprint**, pilih repo ini.
3. Isi `APP_PIN` waktu diminta.
4. Deploy. Alamatnya mengikuti nama service di `render.yaml`.

## Catatan

- File masuk ke folder `downloads/` dan otomatis dibersihkan setelah 3 jam.
- Maksimal dua unduhan berjalan bersamaan; sisanya antre.
- Link bertipe playlist diambil satu videonya saja.
- Video private atau yang butuh login biasanya gagal. Itu batasan dari situs sumber, bukan bug.
- Render free bisa tidur setelah beberapa menit tidak dipakai, jadi buka pertama bisa sedikit lama. Disk-nya juga sementara.

## Struktur

```
app.py                 backend Flask + yt-dlp
templates/index.html   tampilan utama
static/style.css       gaya visual
static/app.js          logika front-end dan polling progres
Dockerfile             image produksi + ffmpeg
render.yaml            konfigurasi Render Blueprint
downloads/             hasil unduhan (dibuat otomatis)
```

## Copyright

© 2027 arif_sepsi
