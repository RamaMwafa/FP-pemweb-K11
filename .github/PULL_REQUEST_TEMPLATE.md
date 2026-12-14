## Ringkasan Perubahan
<!-- Jelaskan perubahan yang dilakukan pada PR ini secara singkat -->

## Area Terkait
- [ ] Backend (`backend/`)
- [ ] Frontend (`frontend/`)
- [ ] Prisma Schema / Migration (`backend/prisma/`)
- [ ] Dokumentasi (`AGENTS.md` / `README.md`)

## Checklist Verifikasi
- [ ] `npm run typecheck` lulus tanpa error
- [ ] `npm run build` lulus tanpa error
- [ ] `npm --prefix frontend run lint` lulus tanpa error (jika menyentuh `frontend/`)
- [ ] Jika mengubah `schema.prisma`, migrasi Prisma sudah dibuat dan tidak merusak seed
- [ ] Tidak ada file `.env` / `.env.local` atau secret yang ikut ter-commit
