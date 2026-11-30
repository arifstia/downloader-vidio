# Video Downloader

Website downloader video dan audio berbasis `yt-dlp`. Antarmuka memakai React + TypeScript + Tailwind CSS, backend memakai Node.js + Express, progres unduhan dikirim lewat Server-Sent Events (SSE), dan riwayat disimpan di SQLite.

**English:** A video/audio downloader powered by yt-dlp. React + TypeScript + Tailwind on the frontend, Node.js + Express on the backend, real-time progress over SSE, and SQLite history.

**Website final:** https://downloader-vidio.onrender.com

## Yang bisa dilakukan

- Menganalisis link dari platform yang didukung `yt-dlp` tanpa daftar platform statis.
- Menampilkan thumbnail, judul, kanal, durasi, platform, dan perkiraan ukuran file.
- Memilih format yang benar-benar tersedia dari sumber: Best Available, 360p sampai 2160p, M4A, MP3, dan WAV.
- Menggabungkan video + audio dengan FFmpeg dan menampilkan progres, kecepatan, serta sisa waktu secara langsung.
- Membatalkan proses, menyimpan file, melihat riwayat milik sendiri, memproses ulang, dan menghapus riwayat.
- File dibersihkan otomatis setelah 3 jam (bisa diatur lewat `RETENTION_HOURS`).

Riwayat dipisah per pengunjung. Server memberi cookie anonim `uvd_sid` (httpOnly, SameSite=Lax) saat pertama kali membuka situs, tanpa login. Riwayat, pembatalan, progres, dan file hanya bisa diakses oleh pemilik session itu.

Pakai hanya untuk konten milikmu atau konten yang boleh kamu unduh.

## Arsitektur

```text
src/                    Frontend React + TypeScript + Tailwind
server/app.js           Endpoint REST + static file
server/downloader.js    Antrean unduhan, progress hook, SSE, pembatalan
server/ytdlp.js         Spawn yt-dlp, deteksi format, pesan error
server/security.js      Validasi URL, SSRF, format, nama file
server/store.js         Riwayat SQLite
server/config.js        Konfigurasi lewat environment variable
storage/downloads/      File sementara hasil unduhan
storage/history.sqlite  Database riwayat
```

`yt-dlp` dipanggil lewat `child_process.spawn` dengan argumen terpisah. URL pengguna tidak pernah dirangkai menjadi perintah shell.

## Menjalankan secara lokal

Butuh Node.js 20+, `yt-dlp`, dan `ffmpeg`.

```bash
./scripts/install.sh
npm run dev
```

Buka `http://localhost:5173`. Vite akan meneruskan `/api` ke backend di port `8787`.

Untuk mode produksi lokal:

```bash
npm run build
npm start
```

Buka `http://localhost:8787`.

Kalau `yt-dlp` atau `ffmpeg` belum ada:

```bash
# Debian / Ubuntu
sudo apt update && sudo apt install -y ffmpeg python3-pip
pip install -U yt-dlp
```

Cek versi lewat `GET /api/health`. Perbarui `yt-dlp` dengan `npm run update:ytdlp`.

## API

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/health` | Status server dan versi yt-dlp |
| `POST` | `/api/analyze` | Analisis URL, mengembalikan metadata dan format |
| `POST` | `/api/download` | Mulai unduhan, mengembalikan `task id` |
| `GET` | `/api/download/:id/progress` | SSE progres unduhan |
| `POST` | `/api/download/:id/cancel` | Membatalkan unduhan |
| `GET` | `/api/download/:id/file` | Mengambil file hasil unduhan |
| `GET` | `/api/history` | Daftar riwayat |
| `DELETE` | `/api/history/:id` | Menghapus entri riwayat |

Contoh:

```bash
curl -sS -H 'Content-Type: application/json' \
  -d '{"url":"https://youtube.com/shorts/-rajCmNroEQ"}' \
  http://localhost:8787/api/analyze
```

## Keamanan

- Hanya `http` dan `https`, tanpa username/password di URL.
- DNS host dicek dan alamat internal/private (SSRF) ditolak.
- Format divalidasi terhadap daftar yang dikenal, bukan string bebas.
- Nama file dibersihkan sebelum dipakai; tidak ada akses filesystem dari input pengguna.
- `spawn` dengan argumen terpisah, tanpa shell dan tanpa injeksi perintah.
- Rate limit 40 permintaan per 15 menit per IP.
- Batas ukuran file, durasi, dan jumlah unduhan bersamaan lewat environment variable.
- Tidak ada fitur untuk melewati DRM, paywall, login, atau pembatasan akses.

## Konfigurasi

Salin `.env.example` ke `.env` lalu sesuaikan. Yang paling sering diubah:

| Variable | Default | Arti |
| --- | --- | --- |
| `PORT` | `8787` | Port backend |
| `MAX_CONCURRENT` | `2` | Jumlah unduhan bersamaan |
| `MAX_BYTES` | `524288000` | Batas ukuran file (500 MB) |
| `MAX_DURATION` | `7200` | Batas durasi video (2 jam) |
| `RETENTION_HOURS` | `3` | Lama file disimpan |
| `YTDLP_BIN` | `yt-dlp` | Path executable yt-dlp |

## Deploy Docker

```bash
docker compose up -d --build
docker compose logs -f
```

Aplikasi tersedia di `http://IP_SERVER:8787`. Volume `./storage` menyimpan file dan database supaya tidak hilang saat container dibuat ulang.

## Deploy VPS Linux

```bash
# 1. Pasang dependensi sistem
sudo apt update && sudo apt install -y nodejs npm ffmpeg python3-pip nginx
pip install -U yt-dlp

# 2. Ambil project dan siapkan aplikasi
git clone <repo> /opt/video-downloader
cd /opt/video-downloader
npm ci && npm run build

# 3. Jalankan dengan process manager
sudo npm install -g pm2
pm2 start scripts/run.sh --name uvd
pm2 save && pm2 startup
```

Contoh reverse proxy Nginx:

```nginx
server {
    listen 80;
    server_name domain-kamu.com;

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_buffering off;
    }
}
```

`proxy_buffering off` penting supaya SSE tidak tertahan di Nginx. Tambahkan HTTPS dengan `certbot --nginx`.

## Testing

```bash
npm test
npm run build
```

Tes mencakup validasi URL, validasi format, sanitasi nama file, penerjemahan error, dan deteksi format. Alur unduhan juga sudah diuji langsung dengan video publik: analisis, MP4, MP3, SSE, pembatalan, riwayat, dan pengambilan file.

## Catatan platform

Beberapa platform, termasuk YouTube, kadang menolak IP data center dengan pesan verifikasi bot. Itu bukan masalah browser atau file privat. Bila terjadi, pesan error di UI akan menjelaskannya. Solusinya ada di sisi server, misalnya memperbarui `yt-dlp`, memakai jaringan dengan reputasi IP yang baik, atau mengubah strategi akses sesuai ketentuan platform.

© 2026-2027 arif_sepsi
