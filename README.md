---
sdk: docker
app_port: 5000
---

# Downloader video

**Link final / Live URL:** https://downloader-vidio.onrender.com

[🇮🇩 Bahasa Indonesia](#bahasa-indonesia) · [🇬🇧 English](#english)

---

## Bahasa Indonesia

Website pengunduh video multi-platform berbasis Flask dan `yt-dlp`. Tempel link, lihat info videonya, pilih format dan kualitas, lalu unduh. Progresnya kelihatan langsung di halaman.

Akses produksi terbuka untuk umum, tanpa login.

### Fitur

- **Kualitas terbaik** — otomatis mengambil video dan audio terbaik sampai 1080p.
- **MP4 / WebM 360p sampai 1080p** — format yang sudah berisi video dan audio sekaligus.
- **MP4 HD** — video resolusi tinggi digabung dengan audio terbaik lewat ffmpeg.
- **MP3 192 kbps** dan **M4A original** — audio saja.
- Progress unduhan, pembatalan, dan tombol simpan file langsung dari browser.

Format yang ditampilkan disusun dari data asli tiap video, jadi yang muncul bergantung pada apa yang disediakan situs sumber.

### Menjalankan lokal

Butuh Python 3, `yt-dlp`, dan `ffmpeg` (untuk menggabungkan video+audio serta konversi MP3).

```bash
pip install -r requirements.txt
chmod +x jalankan.sh
./jalankan.sh
```

Buka `http://localhost:5000` di browser. Kalau dijalankan di HP Termux, alamatnya tetap `localhost:5000` selama browser dan server di perangkat yang sama. Untuk diakses dari perangkat lain, ganti `host` di `app.py` sesuai IP jaringan.

### Deploy

`render.yaml` sudah menyiapkan Render Blueprint berbasis Docker. File `Dockerfile` memasang ffmpeg, sedangkan gunicorn dipakai sebagai server produksi.

1. Push repo ke GitHub.
2. Di Render: **New → Blueprint**, pilih repo ini.
3. Deploy. Alamatnya mengikuti nama service di `render.yaml`.

### Pembaruan yt-dlp otomatis

`.github/workflows/update-ytdlp.yml` jalan tiap hari pukul 03.00 UTC. Workflow ini mengecek versi terbaru yt-dlp di PyPI. Kalau beda dengan versi di `requirements.txt`, workflow yang commit dan push sendiri. Render lalu rebuild otomatis karena ada push ke `main`. Tidak perlu push manual dari HP.

Tombol **Run workflow** di tab Actions juga bisa dipakai kalau mau cek sekarang juga.

### Agar muncul di Google

1. Buka [Google Search Console](https://search.google.com/search-console) dan verifikasi alamat `https://downloader-vidio.onrender.com` (cara termudah: **URL prefix** lalu ikuti petunjuk verifikasi).
2. Di menu **Sitemaps**, kirim `sitemap.xml`. File ini sudah disajikan situs di `https://downloader-vidio.onrender.com/sitemap.xml`.
3. Buka alamat utama di **URL Inspection**, lalu klik **Request indexing**.
4. Sebarkan linknya di GitHub, media sosial, atau situs lain. Google menemukan halaman baru lewat tautan.
5. Tunggu beberapa hari sampai minggu. Pengajuan indeks bukan jaminan langsung muncul, apalagi langsung ranking atas.

Situs sudah menyediakan `robots.txt`, `sitemap.xml`, canonical URL, dan meta description. Ranking tetap bergantung pada kualitas dan tautan masuk, bukan cuma meta tag.

### Catatan

- File masuk ke folder `downloads/` dan otomatis dibersihkan setelah 3 jam.
- Maksimal dua unduhan berjalan bersamaan; sisanya antre.
- Link bertipe playlist diambil satu videonya saja.
- Video private atau yang butuh login biasanya gagal. Itu batasan dari situs sumber, bukan bug.
- Render free bisa tidur setelah beberapa menit tidak dipakai, jadi buka pertama bisa sedikit lama. Disk-nya juga sementara.

### Struktur

```
app.py                 backend Flask + yt-dlp
templates/index.html   tampilan utama
static/style.css       gaya visual
static/app.js          logika front-end dan polling progres
Dockerfile             image produksi + ffmpeg
render.yaml            konfigurasi Render Blueprint
downloads/             hasil unduhan (dibuat otomatis)
```

---

## English

A multi-platform video downloader built with Flask and `yt-dlp`. Paste a link, inspect the video information, pick a format and quality, then download. Progress is shown live on the page.

The production site is open to everyone, no login required.

### Features

- **Best quality** — automatically picks the best video and audio up to 1080p.
- **MP4 / WebM 360p to 1080p** — formats that already contain video and audio together.
- **MP4 HD** — high-resolution video merged with the best audio stream via ffmpeg.
- **MP3 192 kbps** and **original M4A** — audio only.
- Download progress, cancellation, and a save button, all in the browser.

The available formats come from each video's actual metadata, so what you see depends on what the source site provides.

### Run locally

You need Python 3, `yt-dlp`, and `ffmpeg` (for merging video/audio and converting to MP3).

```bash
pip install -r requirements.txt
chmod +x jalankan.sh
./jalankan.sh
```

Open `http://localhost:5000` in your browser. On Termux, the address stays `localhost:5000` as long as the browser and server are on the same device. To reach it from another device, change `host` in `app.py` to your network IP.

### Deployment

`render.yaml` defines a Docker-based Render Blueprint. The `Dockerfile` installs ffmpeg, and gunicorn serves the app in production.

1. Push the repo to GitHub.
2. In Render: **New → Blueprint**, then select this repo.
3. Deploy. The URL follows the service name in `render.yaml`.

### Automatic yt-dlp updates

`.github/workflows/update-ytdlp.yml` runs every day at 03:00 UTC. It checks the latest yt-dlp version on PyPI. If it differs from the version in `requirements.txt`, the workflow commits and pushes the change itself. Render then rebuilds automatically because of the push to `main`. No manual push from your phone is needed.

You can also use the **Run workflow** button in the Actions tab to check immediately.

### Getting discovered on Google

1. Open [Google Search Console](https://search.google.com/search-console) and verify `https://downloader-vidio.onrender.com` (the simplest route is **URL prefix**, then follow the verification steps).
2. Under **Sitemaps**, submit `sitemap.xml`. The site already serves it at `https://downloader-vidio.onrender.com/sitemap.xml`.
3. Open the homepage in **URL Inspection**, then click **Request indexing**.
4. Share the link on GitHub, social media, or other sites. Google finds new pages through links.
5. Wait a few days to a few weeks. Requesting indexing is not a guarantee of immediate inclusion, let alone a top ranking.

The site already provides `robots.txt`, `sitemap.xml`, a canonical URL, and a meta description. Ranking still depends on content quality and incoming links, not just meta tags.

### Notes

- Files go into `downloads/` and are cleaned up after 3 hours.
- At most two downloads run at once; the rest wait in a queue.
- Playlist links download a single video only.
- Private or login-required videos usually fail. That is a limitation of the source site, not a bug.
- The free Render plan may sleep after a few minutes of inactivity, so the first open can be slow. Its disk is temporary too.

### Structure

```
app.py                 Flask + yt-dlp backend
templates/index.html   main page
static/style.css       styling
static/app.js          front-end logic and progress polling
Dockerfile             production image + ffmpeg
render.yaml            Render Blueprint config
downloads/             downloaded files (created automatically)
```

---

## Copyright / Hak cipta

© 2027 arif_sepsi
