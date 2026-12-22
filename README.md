# GoBebas — Belajar Go Interaktif Tanpa Limit

[![CI & Docker Security Scan](https://github.com/von-lubke/go-bebas/actions/workflows/docker-ci.yml/badge.svg)](https://github.com/von-lubke/go-bebas/actions/workflows/docker-ci.yml)

**GoBebas** adalah platform belajar bahasa pemrograman **Go (Golang)** secara interaktif langsung di browser — tanpa batas energi, tanpa login, dan tanpa perlu instalasi Go di komputer lokal. Seluruh kode dijalankan menggunakan interpreter Go berbasis TypeScript langsung di sisi klien (*client-side*), lengkap dengan pengujian otomatis, kuis interaktif, *playground*, dan referensi sintaks (*cheatsheet*).

---

## Fitur Utama

- **Kurikulum Terstruktur (9 Bab · 32 Materi · 870 XP)** — Materi disusun bertahap dari dasar (`fmt.Println`, variabel, kontrol alur) hingga struct, pointer, method, interface, dan konkurensi (goroutine & channel).
- **Eksekusi Go Langsung di Browser** — Menjalankan kode Go dalam hitungan milidetik (`1–3 ms`) dengan proteksi *infinite loop* dan pesan error berbahasa Indonesia beserta nomor baris.
- **Pengujian Otomatis & Petunjuk Bertahap** — Setiap latihan kode dan tantangan dilengkapi *test case* otomatis (termasuk input `stdin`), petunjuk bertahap, serta solusi resmi yang bisa langsung diterapkan ke editor.
- **Kuis Interaktif** — Evaluasi pemahaman konsep dengan pembahasan langsung untuk setiap pilihan jawaban.
- **Go Playground** — Editor bebas dilengkapi template siap pakai (`fmt.Printf`, `fmt.Scan` interaktif, slice & map, goroutine & channel, dll.).
- **Referensi Sintaks (Cheatsheet)** — Ringkasan pola kode Go yang bisa dicari, difilter per kategori, disalin, atau langsung dibuka di Playground dengan satu klik.
- **Mode Terang/Gelap & Penyimpanan Otomatis** — Progres materi, XP, level, kode tersimpan, dan tema otomatis disimpan di `localStorage`.

---

## Kurikulum (9 Bab · 32 Materi)

| Bab | Topik | Jumlah Materi |
| :-: | --- | :-: |
| 1 | Pengenalan Go | 3 (Latihan + Kuis) |
| 2 | Variabel, Tipe Data & Format Output | 4 (termasuk Tantangan Profil) |
| 3 | Operator & Input Interaktif (`fmt.Scan`) | 4 (termasuk Tantangan Suhu) |
| 4 | Percabangan (`if/else`, `switch`) | 4 (termasuk Kuis & Tantangan Grade) |
| 5 | Perulangan (`for`, `break`, `continue`) | 3 (termasuk Tantangan FizzBuzz) |
| 6 | Fungsi (Multiple Return, Error, Variadik, `defer`) | 4 (termasuk Tantangan Statistik) |
| 7 | Array, Slice & Map | 4 (termasuk Tantangan Frekuensi Kata) |
| 8 | Struct, Pointer & Method | 4 (termasuk Tantangan Inventaris Mini) |
| 9 | Bonus: Interface & Konkurensi Go (Goroutine & Channel) | 2 |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Go Engine:** Custom Lexer, Parser, Interpreter, dan Test Evaluator (`src/engine/`)
- **Testing:** Node.js built-in test runner (`node:test`) via `tsx`
- **Container & Web Server:** Multi-stage Docker (`node:22-alpine` → `nginxinc/nginx-unprivileged:alpine`)
- **CI/CD & Security:** GitHub Actions, Docker Buildx (multi-arch `amd64`/`arm64`), Trivy (config & image vulnerability scan), GHCR

---

## Menjalankan Secara Lokal

### Prasyarat
- Node.js **22+**
- npm **10+**

### Langkah-langkah

```bash
# 1. Clone repositori
git clone https://github.com/von-lubke/go-bebas.git
cd go-bebas

# 2. Instal dependensi
npm ci

# 3. Jalankan server pengembangan (http://localhost:3000)
npm run dev
```

### Skrip yang Tersedia

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan Vite dev server di port `3000` |
| `npm run build` | Build production bundle ke direktori `dist/` |
| `npm run preview` | Preview hasil build produksi secara lokal |
| `npm run lint` | Pengecekan tipe TypeScript (`tsc --noEmit`) |
| `npm test` | Menjalankan unit test interpreter Go, integritas 32 materi, template playground, dan cheatsheet |

---

## Menjalankan dengan Docker

### Build & Run Lokal

```bash
# Build image
docker build -t go-bebas:local .

# Jalankan container (port 8080)
docker run -d --name go-bebas -p 8080:8080 go-bebas:local
```

Buka [http://localhost:8080](http://localhost:8080) di browser. Endpoint healthcheck tersedia di `GET /healthz`.

### Pull dari GitHub Container Registry (GHCR)

```bash
docker pull ghcr.io/von-lubke/go-bebas:latest
docker run -d --name go-bebas -p 8080:8080 ghcr.io/von-lubke/go-bebas:latest
```

### Hardening Container
- **Multi-stage build** — Hasil akhir hanya berisi aset statis dan Nginx tanpa Node.js/build tools.
- **Non-root runtime** — Berjalan sebagai user unprivileged (`UID 101`) pada port `8080`.
- **Security headers & caching** — `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `server_tokens off`, gzip, dan cache `immutable` untuk aset hashed.
- **Built-in Healthcheck** — Memeriksa endpoint `/healthz` secara berkala.

---

## Sinkronisasi Cloud dengan Supabase & Deploy Vercel

GoBebas mendukung penyimpanan hybrid: **Local-First (`localStorage`) + Cloud Sync (Supabase PostgreSQL)**. Jika variabel lingkungan Supabase tidak diisi, aplikasi tetap berjalan normal tanpa login.

### 1. Setup Supabase (Gratis)
1. Buat project baru di [Supabase](https://supabase.com/).
2. Buka **SQL Editor → New Query**, salin isi [`supabase/schema.sql`](supabase/schema.sql), lalu klik **Run** (membuat tabel `public.user_progress` beserta **Row Level Security** agar tiap user hanya bisa mengakses datanya sendiri).
3. *(Opsional)* Aktifkan provider OAuth **GitHub** atau **Google** di **Authentication → Providers** (Email & Password aktif secara default).
4. Ambil **Project URL** dan **anon public key** di **Project Settings → API**, lalu simpan di `.env.local`:

```bash
cp .env.example .env.local
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
```

### 2. Deploy ke Vercel
1. Import repositori `von-lubke/go-bebas` di [Vercel](https://vercel.com/).
2. Framework Preset: **Vite** (`npm run build`, output `dist`).
3. Tambahkan Environment Variables `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`, lalu klik **Deploy**.
4. Di Supabase Dashboard (**Authentication → URL Configuration**), masukkan domain Vercel kamu ke **Site URL** dan **Redirect URLs**.

---

## CI/CD, Release & Keamanan Image (Trivy)

### 1. Continuous Integration ([`.github/workflows/docker-ci.yml`](.github/workflows/docker-ci.yml))
Berjalan otomatis pada setiap `push` ke `main` dan `pull_request`:

1. **Job `test`** — Menjalankan `npm ci`, `npm run lint`, `npm test`, dan `npm run build`.
2. **Job `docker`**:
   - **Trivy Config Scan** — Memindai `Dockerfile` dan konfigurasi proyek dari miskonfigurasi tingkat `CRITICAL`/`HIGH`.
   - **Docker Build & Smoke Test** — Membangun image lokal, menyalakan container, dan memverifikasi `/healthz` serta halaman utama.
   - **Trivy Image Vulnerability Scan** — Memindai OS packages & library terhadap kerentanan `CRITICAL`/`HIGH`, mengunggah laporan SARIF ke tab **GitHub Security**, dan menggagalkan pipeline jika ditemukan kerentanan yang sudah memiliki perbaikan (*fix*).
   - **Publish ke GHCR** — Membangun dan mem-push image multi-arsitektur (`linux/amd64`, `linux/arm64`) ke `ghcr.io/von-lubke/go-bebas` saat push ke `main`.

### 2. Release Pipeline ([`.github/workflows/release.yml`](.github/workflows/release.yml))
Berjalan otomatis saat push tag semver (`v*`) atau manual melalui **Actions → Release → Run workflow**:

1. **Validate, Test & Package** — Memvalidasi format tag semver, menjalankan `lint`, `test`, `build`, lalu mengemas `go-bebas-<tag>-dist.tar.gz`, `go-bebas-<tag>-dist.zip`, dan `SHA256SUMS.txt`.
2. **Docker Build, Trivy Scan & Publish** — Menjalankan smoke test + security gate Trivy (`CRITICAL`/`HIGH`), lalu mem-push image multi-arch (`linux/amd64`, `linux/arm64`) ke GHCR dengan tag `vX.Y.Z`, `X.Y.Z`, `X.Y`, dan `latest` (untuk rilis stabil).
3. **GitHub Release** — Membuat GitHub Release otomatis lengkap dengan *auto-generated changelog*, image digest Docker, dan lampiran arsip statis + checksum.

```bash
# Membuat rilis baru via Git tag
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0
```

### Menjalankan Scan Trivy Secara Lokal

```bash
# Scan Dockerfile & konfigurasi
docker run --rm -v "$PWD:/work:ro" aquasec/trivy:latest config --severity CRITICAL,HIGH /work

# Scan Docker image
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest image --severity CRITICAL,HIGH --ignore-unfixed go-bebas:local
```

---

## Catatan & Batasan Interpreter Go

GoBebas dirancang khusus untuk pembelajaran **Go Fundamentals** secara instan di browser tanpa backend compiler:

- **Package standar yang didukung:** `fmt`, `strings`, `strconv`, `math`, `sort`, `errors`, dan `time` (subset untuk pembelajaran).
- **Konkurensi:** Goroutine dan channel disimulasikan secara kooperatif (*cooperative scheduling*) di browser sehingga aman dan deterministik untuk materi pengenalan.
- **Di luar cakupan (gunakan Go toolchain asli untuk ini):** `net/http`, `os` / filesystem I/O, `encoding/json`, `sync.Mutex`, generics tingkat lanjut, dan third-party Go modules (`go.mod`).

---

## Struktur Proyek

```text
go-bebas/
├── .github/workflows/
│   ├── docker-ci.yml         # CI: lint, test, build, Trivy scan, & push GHCR
│   └── release.yml           # Release: semver tag, dist archive, Trivy, GHCR, & GitHub Release
├── src/
│   ├── components/           # UI: Roadmap, LessonWorkspace, Quiz, Playground, Cheatsheet
│   ├── data/                 # Kurikulum 9 bab (32 materi) & template playground
│   ├── engine/               # Lexer, Parser, Interpreter, Evaluator, & unit test Go
│   ├── utils/                # Syntax highlighting & localStorage progress store
│   ├── App.tsx               # Root aplikasi & navigasi utama
│   └── main.tsx              # Entry point React
├── Dockerfile                # Multi-stage build (Node 22 → Nginx unprivileged)
├── nginx.conf                # Konfigurasi Nginx SPA, security headers, & /healthz
├── .dockerignore
├── package.json
└── vite.config.ts
```
