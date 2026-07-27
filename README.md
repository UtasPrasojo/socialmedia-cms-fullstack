# CMS Manajemen Konten & KOL

Dashboard admin untuk **Manajemen Konten** dan **Manajemen KOL/Influencer**, dengan
Google Sheets sebagai sumber data utama (baca, tambah, edit, hapus baris, dan
buat tab baru — semua lewat Google Sheets API). Dibangun dengan Next.js App
Router, TypeScript, Tailwind CSS, dan shadcn/ui.

## Tech stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS v4** + **shadcn/ui** (Button, Table, Sheet, Dialog, Select, dll)
- **googleapis** — koneksi ke Google Sheets API v4 lewat service account
- **@vercel/blob** — penyimpanan file gambar (URL-nya yang disimpan ke sheet)
- **jose** + **bcryptjs** — sesi login (JWT cookie) & hash password admin
- **zod** — validasi form/API
- **swr** — data fetching + cache di sisi client

## Struktur project

```
src/
  app/
    (auth)/login/page.tsx          # Halaman login
    (dashboard)/layout.tsx         # Shell dashboard: Sidebar + Topbar
    (dashboard)/content/page.tsx   # Halaman Manajemen Konten
    (dashboard)/kol/page.tsx       # Halaman Manajemen KOL
    api/
      auth/login/route.ts         # POST login → set cookie sesi
      auth/logout/route.ts        # POST logout → hapus cookie
      content/route.ts            # GET (list) / POST (create) konten
      content/[row]/route.ts      # PUT (update) / DELETE per baris
      kol/route.ts                # GET (list) / POST (create) KOL
      kol/[row]/route.ts          # PUT (update) / DELETE per baris
      upload/route.ts             # POST file → Vercel Blob → return URL
      sheets/new-tab/route.ts     # POST → buat tab baru di spreadsheet
    layout.tsx / page.tsx / globals.css
  components/
    layout/                       # Sidebar, Topbar
    content/                      # ContentTable, ContentFormDrawer
    kol/                          # KolTable, KolFormDrawer
    shared/                       # ImagePreview, ImageUploadField, SelectAction,
                                   # EmptyState, ErrorState, ConfirmDeleteDialog,
                                   # LinkCell, TableSkeleton, NewSheetTabDialog
    ui/                           # komponen dasar shadcn/ui
  lib/
    google/
      sheets-client.ts            # Auth service account → Sheets API client
      sheets-service.ts           # Engine generik: read/append/update/delete/addSheet
    content/schema.ts             # Kolom + validasi Manajemen Konten
    content/service.ts            # CRUD Manajemen Konten (pakai sheets-service)
    kol/schema.ts, kol/constants.ts, kol/service.ts   # sama, untuk KOL
    auth/session.ts, auth/credentials.ts              # sesi login
    config.ts                     # baca env var spreadsheet ID/gid
    format.ts, fetcher.ts, utils.ts
  types/index.ts                  # FieldConfig, SheetRow, dsb
  proxy.ts                        # (dulu "middleware.ts") — proteksi route + sesi
scripts/
  hash-password.mjs               # generate ADMIN_PASSWORD_HASH dari password
```

## Arsitektur singkat

- **Satu "engine" Sheets generik** (`lib/google/sheets-service.ts`) dipakai oleh
  kedua modul. Ia tidak tahu apa-apa soal "konten" atau "KOL" — hanya tahu
  "sheet dengan header row + data row". Konten dan KOL masing-masing hanya
  mendefinisikan daftar kolom (`lib/content/schema.ts`, `lib/kol/schema.ts`).
- **Mapping kolom otomatis dari header row**: setiap field punya `aliases`
  (nama alternatif). Header sheet dicocokkan (case-insensitive, spasi
  diabaikan) ke alias tsb, sehingga urutan/penulisan kolom di sheet asli tidak
  perlu persis sama dengan kode — lihat bagian "Menyesuaikan sheet" di bawah.
- **ID baris = nomor baris asli** di sheet (Google Sheets tidak punya primary
  key). Update selalu re-fetch baris tsb dulu sebelum menulis, supaya kolom
  yang tidak sedang diedit tidak ikut tertimpa kosong.
- **Gambar tidak pernah disimpan ke sheet** — file diupload ke Vercel Blob,
  hanya URL publiknya yang ditulis ke kolom "Preview". Lihat
  `src/app/api/upload/route.ts` dan `components/shared/image-upload-field.tsx`.
- **Login single-admin** (sesuai scope: sederhana, bukan multi-user/role).
  Password disimpan sebagai bcrypt hash di env var, sesi berupa JWT di cookie
  httpOnly (`lib/auth/session.ts`), diperiksa oleh `src/proxy.ts` (Next 16
  merename konvensi `middleware.ts` → `proxy.ts`).

### Keterbatasan Google Sheets API (sengaja, dengan solusinya)

Didokumentasikan juga sebagai komentar di `lib/google/sheets-service.ts`:

1. **Tidak ada primary key** → dipakai nomor baris hidup sebagai id. Cukup
   untuk tim kecil; kalau butuh banyak admin mengedit bersamaan secara intens,
   pertimbangkan migrasi ke database asli.
2. **Tidak ada query/filter di server** → search & filter dilakukan di client
   setelah fetch seluruh sheet. Aman untuk ribuan baris; di atas itu,
   pertimbangkan database.
3. **Kolom wajib match header** → kalau field yang dikonfigurasi tidak
   ketemu kolomnya di header sheet, create/update akan gagal dengan pesan
   error yang jelas (bukan menulis ke kolom yang salah).

## Setup environment variable

Salin `.env.example` ke `.env.local`, lalu isi:

| Variable | Keterangan |
|---|---|
| `SESSION_SECRET` | String acak panjang, mis. `openssl rand -base64 32` |
| `ADMIN_USERNAME` | Username admin |
| `ADMIN_PASSWORD_HASH` | Hash bcrypt dari password admin (lihat di bawah) |
| `CONTENT_SHEET_ID` | ID spreadsheet Manajemen Konten (dari URL sheet) |
| `CONTENT_SHEET_GID` | Tab default sebelum admin pernah switch dari UI (lihat bagian "Tab aktif" di bawah) |
| `KOL_SHEET_ID` / `KOL_SHEET_GID` | Sama, untuk sheet KOL |
| `GOOGLE_SHEETS_CLIENT_EMAIL` | Email service account |
| `GOOGLE_SHEETS_PRIVATE_KEY` | Private key service account (format PEM, `\n` literal) |
| `BLOB_READ_WRITE_TOKEN` | Token Vercel Blob untuk upload gambar |

Generate hash password:

```bash
node scripts/hash-password.mjs "password-admin-anda"
```

Script ini mencetak hash yang **sudah di-escape** siap ditempel ke
`.env.local` / Vercel. Ini penting karena Next.js secara otomatis melakukan
*variable expansion* untuk `$VAR` di dalam file `.env*` (seperti
`dotenv-expand`) — hash bcrypt penuh karakter `$` (contoh: `$2b$10$...`),
sehingga kalau ditempel apa adanya, setiap `$xxx` akan dianggap referensi
variabel lain dan **senyap ter-corrupt** (login akan selalu gagal tanpa error
yang jelas). Solusinya: setiap `$` harus ditulis `\$` di file env — sudah
otomatis dilakukan oleh script di atas.

## Google Sheets API — cara koneksi

1. Buka [Google Cloud Console](https://console.cloud.google.com/), buat
   project baru (atau pakai yang sudah ada).
2. Aktifkan **Google Sheets API** (APIs & Services → Library → cari "Google
   Sheets API" → Enable).
3. Buat **Service Account** (APIs & Services → Credentials → Create
   Credentials → Service Account). Setelah dibuat, buka tab **Keys** → Add Key
   → JSON, lalu download file JSON-nya.
4. Dari file JSON tsb, ambil:
   - `client_email` → isi ke `GOOGLE_SHEETS_CLIENT_EMAIL`
   - `private_key` → isi ke `GOOGLE_SHEETS_PRIVATE_KEY` (biarkan `\n` apa
     adanya, jangan diubah jadi newline asli kalau ditempel di UI env var
     Vercel/`.env.local` sebagai satu baris)
5. **Share kedua Google Sheet** (Konten & KOL) ke email service account
   tersebut dengan akses **Editor** — tanpa ini, API akan menolak akses
   walau credential-nya benar.
6. Isi `CONTENT_SHEET_ID`/`KOL_SHEET_ID` dan `..._GID` dari URL sheet:
   ```
   https://docs.google.com/spreadsheets/d/<SHEET_ID>/edit?gid=<GID>#gid=<GID>
   ```

## Tab aktif (bisa di-switch langsung dari UI)

Dropdown "Tab" di toolbar Manajemen Konten/KOL memungkinkan admin **mengganti
tab aktif kapan saja tanpa ubah env var atau redeploy** — cocok untuk sheet
yang dipecah per bulan (April, Mei, Juni, dst).

Pilihan tab tersimpan sebagai **Developer Metadata** di level spreadsheet
(lihat `getActiveTabGid`/`setActiveTabGid` di
`src/lib/google/sheets-service.ts`) — bukan cookie/localStorage per browser,
jadi begitu satu admin switch tab, **semua admin/device langsung ikut
melihat tab yang sama** (bukan cuma yang melakukan switch). `..._SHEET_GID` di
env var tetap ada sebagai default awal, dipakai hanya sebelum switch pertama
kali dilakukan.

Endpoint terkait: `GET /api/sheets/tabs?target=content|kol` (daftar tab +
tab aktif) dan `POST /api/sheets/active-tab` (ganti tab aktif).

## Menyesuaikan nama sheet, range, dan kolom

- **Rename tab di Google Sheets aman** — aplikasi mengenali tab lewat gid
  (angka), lalu resolve ke judul tab yang berlaku saat itu lewat Sheets API,
  jadi rename tidak perlu ubah kode/env.
- **Kolom yang dibaca/ditulis**: edit `CONTENT_FIELDS` di
  `src/lib/content/schema.ts` atau `KOL_FIELDS` di `src/lib/kol/schema.ts`.
  Tiap field punya `aliases` — daftar kemungkinan teks header di sheet asli
  (tidak case-sensitive, spasi/simbol diabaikan). Kalau sheet asli punya
  kolom tambahan, tambahkan entry baru di array tsb (key, label, aliases,
  type) — tidak ada bagian lain yang perlu diubah.
- **Range baris/kolom yang di-fetch**: konstanta `DATA_RANGE_COLUMNS` di
  `src/lib/google/sheets-service.ts` (default `A1:Z1000`). Ubah kalau sheet
  punya lebih dari 1000 baris atau 26 kolom.
- **Pilihan dropdown "Action" KOL**: edit array `KOL_ACTION_OPTIONS` di
  `src/lib/kol/constants.ts` — dipakai otomatis oleh dropdown Action di tabel,
  form, dan filter status.

## Run project lokal

```bash
npm install
cp .env.example .env.local   # lalu isi sesuai instruksi di atas
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) — akan redirect ke
`/login` bila belum ada sesi.

## Deploy ke Vercel

1. Push repo ini ke GitHub/GitLab/Bitbucket, lalu **Import Project** di
   [vercel.com/new](https://vercel.com/new).
2. Di **Project Settings → Environment Variables**, isi semua variable yang
   sama seperti `.env.example` (untuk `ADMIN_PASSWORD_HASH`, tetap escape
   setiap `$` menjadi `\$`).
3. Tambahkan **Vercel Blob store**: Project → Storage → Create Database →
   Blob. Setelah terhubung, `BLOB_READ_WRITE_TOKEN` otomatis terisi di env
   production/preview. Untuk development lokal, jalankan
   `vercel env pull .env.local` setelah login `vercel` CLI dan link project,
   supaya token ikut ter-pull.
4. Deploy. Next.js API routes (`/api/**`) otomatis jadi Vercel Functions;
   tidak ada konfigurasi tambahan yang diperlukan.

## Fitur

**Manajemen Konten**: tabel spreadsheet-style (Preview thumbnail, Referensi,
Link File yang bisa diklik, Comment), search, tambah/edit/hapus baris, upload
gambar (atau tempel URL langsung), dropdown **Tab aktif** untuk switch tab
sheet langsung dari UI, serta tombol "Tab Baru" untuk membuat tab sheet baru
dengan header yang sama.

**Manajemen KOL**: tabel dengan kolom NO, Username, Keputusan Sebelum Nego,
Action (dropdown berwarna, bisa diubah cepat langsung dari tabel tanpa buka
form), Schedule, Payment, Paket, Final Price (format Rupiah), Schedule Up,
Output IG & Output TikTok (link), plus search username, filter status,
dropdown **Tab aktif**, dan tombol "Tab Baru".

## Catatan implementasi

- Login: single-admin sederhana sesuai scope proyek — bukan sistem
  multi-user/role. Mudah diperluas ke NextAuth/multi-user kalau dibutuhkan
  nanti, karena sesi sudah dipisah rapi di `lib/auth/`.
- Preview gambar dirender dengan `<img>` biasa (bukan `next/image`) karena
  URL gambar bisa dari host mana saja (Drive, Blob, CDN apa pun) yang ditempel
  admin — `next/image` mewajibkan allow-list domain di depan.
