# FP-pemweb-K11 — Kantin Kampus Online

Aplikasi web full-stack pemesanan kantin kampus online (*Final Project Pemrograman Web ET234305 — Kelompok K11, Departemen Teknologi Informasi ITS*).

> **Status Proyek**: Fondasi tech stack telah siap. Draf proses bisnis dan skema database akan ditambahkan setelah difinalisasi oleh tim.

---

## Tech Stack

- **Backend (`backend/`)**: Node.js, Express 5, TypeScript, Prisma `6.19.3`, PostgreSQL (Neon / Docker lokal), Zod, `bcryptjs`, Vitest
- **Frontend (`frontend/`)**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Fetch API

## Struktur Folder

```text
FP-pemweb-K11/
├── AGENTS.md              # Panduan arsitektur & syarat minimum proyek
├── docker-compose.yml     # PostgreSQL lokal opsional (jika belum pakai Neon)
├── package.json           # Script monorepo (dev, build, typecheck, test, db:*)
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma  # Konfigurasi Prisma + Neon PostgreSQL
│   │   └── seed.ts        # Entry point seed database
│   └── src/
│       ├── app.ts         # Konfigurasi Express app & middleware
│       ├── server.ts      # Entry point HTTP server
│       ├── config/        # Loader environment variables
│       ├── lib/           # Singleton PrismaClient
│       ├── middleware/    # Global error handler & 404 handler
│       ├── routes/        # API routes (/api/health)
│       └── utils/         # Pagination helper & password hashing (bcryptjs)
└── frontend/
    └── src/
        ├── app/           # Halaman Next.js App Router
        ├── components/    # Komponen UI reusable (Loading, Empty, Error)
        └── lib/           # Typed Fetch API wrapper
```

---

## Cara Menjalankan di Localhost

### 1. Prasyarat
- **Node.js** v20.9+ (disarankan v22+)
- **npm** v10+
- Akun **Neon PostgreSQL** (atau **Docker** untuk database lokal)

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Konfigurasi Environment Variables
Salin file `.env.example` di `backend/` dan `frontend/`:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Isi `DATABASE_URL` (pooled) dan `DIRECT_URL` (direct) di `backend/.env` menggunakan connection string Neon Anda. Jika ingin memakai PostgreSQL lokal via Docker:

```bash
docker compose up -d
```
Lalu aktifkan baris local Docker Postgres di `backend/.env`.

### 4. Generate Prisma Client (dan Migrasi/Seed setelah skema tersedia)
```bash
npm run db:generate
# Setelah model ditambahkan ke backend/prisma/schema.prisma:
# npm run db:migrate
# npm run db:seed
```

### 5. Jalankan Development Server
```bash
npm run dev
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000/api/health`

### 6. Perintah Testing & Build
```bash
npm test        # Menjalankan unit test backend (Vitest)
npm run typecheck
npm run build
```

---

## Dokumentasi Pengumpulan (Diisi Setelah Fitur Selesai)

### Analisis Singkat & Proses Bisnis
- *TBD — Menunggu finalisasi draf proses bisnis pemesanan kantin kampus.*

### Entity Relationship Diagram (ERD)
- *TBD — Akan ditambahkan setelah skema Prisma difinalisasi.*

### Bukti Skenario Pengujian
1. **Alur Berhasil (Happy Path)**: *TBD*
2. **Positive & Negative Cases**: *TBD*
3. **Akurasi Dashboard**: *TBD*

### Kontribusi Anggota Kelompok (4 Mahasiswa)
| Nama | NRP | Role |
| --- | --- | --- |
| Izzat Ilham Wahyudi | 5027251062 | Fullstack |
| Anggota 2 | - | *TBD* |
| Anggota 3 | - | *TBD* |
| Anggota 4 | - | *TBD* |

### Tangkapan Layar Aplikasi
- *TBD*
