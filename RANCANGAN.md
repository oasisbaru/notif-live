# Rancangan Notif Live TikTok

Rancangan dan checklist proyek, per 25 Desember 2026

## Cara melanjutkan di chat baru

Lampirkan dokumen ini (unduh sebagai Word atau PDF), lalu tempel pesan berikut:

> Ini rancangan proyekku. Baca dulu, lihat checklist, lalu lanjutkan dari langkah pertama yang belum ✅. Diskusi dulu, jangan eksekusi apa pun sebelum aku bilang boleh.

Setiap kali satu langkah selesai, ganti tandanya dan isi bagian Catatan progres di paling bawah.

## Cara kerja

- Rancangan ini diperbarui oleh Claude setiap ada kemajuan.
- Perubahan sedikit: beri potongan kode dan lokasinya, aku edit sendiri.
- Perubahan banyak: beri zip.
- Diskusi dulu sebelum eksekusi.

## Status saat ini

**Tahap 4A selesai** (panel, cron-job.org, notif). 4B terpasang. Halaman detail akun dan kartu live baru sudah dibuat, menunggu dipasang dan dicoba. Tes Tahap 1 di jam berbeda masih perlu dilakukan.

## Tujuan dan batasan

- Tahu siapa saja yang sedang live dari daftar akun yang dipantau, lewat bot Telegram dan panel web. Langsung menonton bukan prioritas.
- Semuanya gratis, tanpa verifikasi kartu.
- Otomatis, tanpa perangkat sendiri yang harus menyala.
- Jumlah akun ratusan, bisa bertambah sampai sekitar 1000.
- Tanpa cookies atau login TikTok.

## Susunan teknologi

| Bagian | Pakai |
| --- | --- |
| Pengecek | GitHub Actions, Python, library TikTokLive (tidak resmi) |
| Pemicu | cron-job.org |
| Panel dan API | Next.js di Vercel |
| Tampilan | Tailwind, shadcn/ui, Motion Primitives |
| Database | Supabase (PostgreSQL) |
| Notifikasi | Bot Telegram |

## Alur kerja

1. cron-job.org memicu workflow GitHub.
2. Tiap job meminta daftar akun aktif ke API panel.
3. Akun dicek satu per satu sesuai urutan, jeda 2 sampai 3 detik.
4. Akun yang baru mulai live langsung dikirim ke Telegram.
5. Hasil dilaporkan ke API panel per kelompok, lalu disimpan ke Supabase.
6. Setelah selesai, istirahat 5 menit, lalu run ditutup. Pemicu berikutnya memulai lagi dari awal.

## Pengecek

- **Job:** 2 (bisa 1 sampai 3) lewat fitur matrix, diatur lewat panel (tabel `pengaturan`); GitHub Variables `JUMLAH_JOB` hanya cadangan kalau panel tidak menjawab. Daftar dibagi per blok berurutan.
- **Tumpang tindih:** pakai `concurrency` dengan `cancel-in-progress: false`.
- **Pemicu:** POST ke `https://api.github.com/repos/{owner}/{repo}/actions/workflows/cek-live.yml/dispatches` dengan body `{"ref":"main"}`. Token GitHub jenis fine-grained, izin Actions tulis, hanya untuk repo ini.
- **Gagal dicek:** statusnya tidak diketahui, bukan offline. Live tidak dianggap selesai.
- **Gagal beruntun:** 10 kali berturut-turut berarti berhenti 10 menit. Kalau masih gagal, putaran dihentikan dan run dianggap gagal.
- **Peringatan bot:** satu pesan saat run mulai gagal, satu pesan saat pulih. Tidak diulang selama masih gagal.
- **Nama tampilan:** ikut tersimpan setiap kali akun dicek, tanpa permintaan tambahan.
- **Log:** jangan mencetak username karena repo publik.

## Notifikasi

Satu pesan untuk tiap live baru:

```
🔴 Nama Tampilan (@username) sedang live
https://www.tiktok.com/@username/live
```

Kalau nama tampilan tidak ada, cukup `🔴 @username sedang live`.

## Panel

- Masuk dengan password.
- **Ringkasan:** jumlah akun, jumlah sedang live, waktu putaran terakhir, jumlah gagal.
- **Sedang live:** bagian paling atas, berupa kartu berisi nama, lama live, dan tombol Tonton.
- **Daftar akun:** cari, filter (Semua, Live, Dijeda, Gagal), jeda, hapus, pindah ke atas.
- **Tambah akun:** tempel banyak baris atau unggah `.txt` / `.csv`. Menerima `nama`, `@nama`, atau link profil. Pilih masuk di awal atau akhir antrian. Ada ringkasan baru, sudah ada, dan tidak valid sebelum disimpan.
- **Riwayat 14 hari:** filter Hari ini, 7 hari, 14 hari, atau tanggal tertentu; filter akun dan status; urut terbaru, terlama, durasi terpanjang, atau nama; unduh CSV. Klik akun untuk melihat riwayatnya sendiri.
- **Tampilan:** nyaman di HP (tabel menjadi kartu), mode terang dan gelap, animasi seperlunya.

Waktu mulai, selesai, dan durasi adalah perkiraan, sesuai kapan skrip mengetahuinya. Waktu ditampilkan dalam WIB.

**Tampilan yang disepakati:** navbar (Beranda, Akun), tabel di halaman Akun (kartu di HP), grid ringkasan, logo sendiri, ikon Lucide, tema gelap bawaan, muat ulang otomatis tiap 1 menit. Warna: `#2D3142`, `#4F5D75`, `#BFC0C0`, `#FFFFFF`, `#EF8354`. Font Geist.

## Halaman detail akun (dibuat, menunggu dicoba)

- Kartu live: lingkaran huruf awal, nama, username, lama live. Bagian atas kartu membuka `/akun/[username]`.
- Tombol Tonton di baris tersendiri di bawah garis pemisah, membuka TikTok di tab baru. Tombol tidak berada di dalam area klik kartu dan tidak menumpuk (dua tautan terpisah, tanpa posisi absolut).
- Isi halaman (data 14 hari): status dan lama live sekarang, jumlah live, total dan rata-rata durasi, jam biasanya mulai (kalau data cukup), daftar live, tombol Tonton.
- Bisa dibuka juga dari tabel Akun dan Riwayat.

## Database

```sql
create table akun (
  id bigint generated always as identity primary key,
  username text not null unique,
  nama_tampil text,
  urutan integer not null,
  aktif boolean not null default true,
  sedang_live boolean not null default false,
  gagal_beruntun integer not null default 0,
  terakhir_dicek timestamptz,
  terakhir_live timestamptz,
  nama_diperbarui timestamptz,
  dibuat timestamptz not null default now()
);

create table riwayat_live (
  id bigint generated always as identity primary key,
  akun_id bigint not null references akun(id) on delete cascade,
  mulai timestamptz not null,
  selesai timestamptz
);
create unique index satu_live_aktif on riwayat_live(akun_id) where selesai is null;

create table putaran (
  id bigint generated always as identity primary key,
  job integer not null,
  mulai timestamptz not null,
  selesai timestamptz,
  jumlah_dicek integer not null default 0,
  jumlah_gagal integer not null default 0
);

alter table akun enable row level security;
alter table riwayat_live enable row level security;
alter table putaran enable row level security;
```

File `sql/schema.sql` juga berisi fungsi `simpan_hasil` dan `grant` untuk `service_role`. `SUPABASE_SERVICE_ROLE_KEY` diisi dengan secret key (`sb_secret_...`).

Panel mengakses database hanya dari sisi server. Data riwayat dan putaran yang lebih dari 14 hari dihapus otomatis.

## API untuk pengecek dan rahasia

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/checker/accounts` | Daftar akun aktif berurutan beserta status terakhirnya |
| `POST /api/checker/results` | Terima hasil cek, perbarui status dan riwayat |

Keduanya wajib memakai header `x-checker-key`.

- `accounts` membalas `{ akun: [{ id, username, nama_tampil, sedang_live, gagal_beruntun, nama_diperbarui }] }`.
- `results` menerima `{ job, putaran_id?, selesai?, hasil: [{ id, status, nama_tampil? }] }`, status `live`, `offline`, atau `gagal`, maksimal 200 per kiriman. Balasan: `{ putaran_id }`.

| Disimpan di | Isi |
| --- | --- |
| GitHub Secrets | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `PANEL_URL`, `CHECKER_KEY`, `TEST_ACCOUNTS` (hanya untuk tes) |
| Vercel | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CHECKER_KEY`, `PANEL_PASSWORD`, `SESSION_SECRET` |
| cron-job.org | Token GitHub |

Jangan pernah menaruh nilai rahasia di repo, di dokumen ini, atau di chat.

## Susunan repo

```
.github/workflows/cek-live.yml
checker/check.py
checker/requirements.txt
panel/            (Next.js)
sql/schema.sql
RANCANGAN.md      (salinan dokumen ini)
```

## Risiko

- TikTok bisa memblokir atau membatasi server GitHub. Ini penentu utama.
- GitHub bisa membatasi workflow yang jalan hampir nonstop.
- Library tidak resmi bisa rusak sewaktu-waktu.
- Jadwal di repo publik bisa dinonaktifkan setelah 60 hari tanpa aktivitas.
- Vercel Hobby hanya untuk pemakaian pribadi non-komersial.
- Proyek gratis Supabase bisa dijeda kalau lama tidak dipakai.
- Live yang sangat singkat bisa terlewat.

## Panduan commit dan push

Jalankan di terminal Antigravity, di dalam folder `notif-live`. Ganti `USERNAME` dan `PESAN_KAMU`.

### Cek akun yang akan commit

```bash
git config user.name
git config user.email
git remote -v
```

Dua baris pertama adalah **nama di commit**. Baris ketiga menunjukkan repo tujuan push. Akun yang **login untuk push** bisa berbeda dari nama di commit; kalau punya GitHub CLI, cek dengan `gh auth status`.

### Atur akun untuk repo ini saja

Repo ini publik, jadi pakai email noreply dari GitHub (Settings lalu Emails) supaya email asli tidak terlihat.

```bash
git config user.name "USERNAME"
git config user.email "EMAIL_NOREPLY_KAMU"
```

### Push pertama

```bash
git init -b main
git add .
git commit -m "PESAN_KAMU"
git remote add origin https://github.com/oasisbaru/notif-live.git
git push -u origin main
```

### Push berikutnya

```bash
git status
git add .
git commit -m "PESAN_KAMU"
git push
```

Lihat daftar di `git status` dulu. Jangan sampai ada file berisi token atau daftar akun.

### Cek siapa yang commit

```bash
git log -3 --format="%h | %an <%ae> | %s"
```

Di web GitHub, buka daftar Commits untuk melihat akun yang tercatat.

### Kalau akunnya salah

Sebelum push: atur ulang nama dan email, lalu jalankan:

```bash
git commit --amend --reset-author --no-edit
```

Perintah itu hanya memperbaiki commit terakhir. Kalau sudah terlanjur di-push, setelahnya perlu `git push --force-with-lease`, dan jejak lamanya bisa saja masih bisa diakses di GitHub.

## Checklist

Tanda: ⬜ belum, 🟨 sedang dikerjakan, ✅ selesai, ❌ gagal.

### Tahap 0: persiapan

✅ Buat bot lewat @BotFather, lalu tekan Start di bot

✅ Ambil chat ID Telegram

✅ Buat repo GitHub publik

✅ Isi GitHub Secrets untuk tes

✅ Pilih 5 username tes, usahakan ada yang sedang live

### Tahap 1: tes 5 akun

✅ Skrip cek status live

✅ Tes ambil nama tampilan

✅ Notif sampai di Telegram

🟨 Hasil cocok dengan kondisi asli di TikTok

⬜ Diulang di beberapa jam berbeda tanpa diblokir

Jangan lanjut kalau cek status live gagal. Bahas cara lain dulu.

### Tahap 2: database dan API

✅ Buat proyek Supabase dan jalankan skema

✅ Buat dua endpoint pengecek

✅ Pasang di Vercel

### Tahap 3: pengecek penuh

✅ Ambil daftar dari API, 2 job

✅ Notif sekali per live

🟨 Penanganan gagal dan istirahat

✅ Pasang cron-job.org

### Tahap 4: panel

✅ Login password

✅ Daftar akun dan bagian sedang live

✅ Tambah batch dan unggah file

✅ Riwayat, filter, urutan, unduh CSV

✅ Buka profil, label Perlu dicek (gagal 5 kali), unduh daftar akun TXT

🟨 Hapus otomatis lebih dari 14 hari

✅ Logo dan ikon tab

✅ Bilah pilihan melayang

✅ Isian dikosongkan setelah simpan

✅ Hover, ikon tombol, dan tema gelap bawaan

🟨 Halaman detail akun `/akun/[username]` dan kartu live baru

⬜ Rapikan tampilan HP dan tema gelap

🟨 Atur jumlah job lewat panel

🟨 Favorit (hanya tampilan panel)

🟨 Unggah file yang lebih rapi

🟨 Logo, navbar HP, judul Akun (modal tambah) dan Riwayat (per hari)

🟨 Peringatan pengecek berhenti di Beranda

### Tahap 5: naik bertahap

⬜ 50 akun selama 1 sampai 2 hari

⬜ 300 akun

⬜ Di atas 300, pertimbangkan 3 job

## Catatan progres

| Tanggal | Yang dikerjakan | Hasil atau kendala | Langkah berikutnya |
| --- | --- | --- | --- |
| 25 Des 2026 | Diskusi rancangan | Disepakati | Tahap 0 |

**25 Des 2026, sore:** tes pertama berhasil jam 16:06. Kode Tahap 2 (folder `panel/` dan `sql/schema.sql`, panduan di `PANDUAN-TAHAP2.md`) sedang disiapkan. Langkah berikutnya: jalankan skema di Supabase (region Singapore), pasang `panel/` di Vercel (Root Directory `panel`), isi `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CHECKER_KEY`, lalu tes kedua endpoint. Setelah itu Tahap 3: ubah `checker/check.py` agar memakai API, 2 job, dan cron-job.org. Perbaikan kecil: nama yang berisi karakter tak terlihat dianggap kosong.

**25 Des 2026, lanjutan:** Tahap 2 selesai sesuai `PANDUAN-TAHAP2.md`. Langkah berikutnya: bahas Tahap 3 setelah melihat `checker/check.py` dan `.github/workflows/cek-live.yml`.

**25 Des 2026, Tahap 3:** `checker/check.py` dan `cek-live.yml` versi penuh ditulis dan diuji dengan data tiruan. Berikutnya: pasang di repo, isi Secrets, jalankan manual, lalu cron-job.org.

**25 Des 2026:** run workflow versi penuh berhasil setelah `PANEL_URL` diperbaiki. Peringatan diubah supaya tidak spam. Berikutnya: pastikan notif tidak dobel, lalu pasang cron-job.org.

**25 Des 2026, Tahap 4A:** panel terpasang dan fitur dicoba, aman. Ditambah navbar, tabel, dan palet baru. Perbaikan logo, ikon tab, bilah pilihan, isian, hover, ikon, dan tema gelap dibuat. Berikutnya: pasang dan cek, pastikan cron-job.org, lalu 4B (riwayat).

**25 Des 2026, penutup 4A:** perbaikan tampilan terpasang, cron-job.org dan notif dikonfirmasi oke. Berikutnya: diskusi 4B.

**25 Des 2026, Tahap 4B:** disepakati tetap navbar. Riwayat, unduh TXT/CSV, buka profil, dan `sql/hapus-otomatis.sql` dibuat. Berikutnya: pasang, jalankan SQL, coba.

**25 Des 2026, sebelum ganti chat:** halaman detail akun dan kartu baru disetujui, kode belum diubah. Kode terbaru ada di https://github.com/oasisbaru/notif-live. Perlu dikonfirmasi: `sql/hapus-otomatis.sql` sudah dijalankan di Supabase atau belum.

**25 Des 2026, halaman detail:** `/akun/[username]` dan kartu live baru dibuat. Build lolos dan alur klik diuji dengan data tiruan. Nama di tabel Akun dan Riwayat sekarang membuka halaman detail. "Jam biasanya mulai" tampil kalau ada minimal 5 live dan separuhnya jatuh dalam rentang 3 jam yang sama. Berikutnya: pasang dan coba di data asli.

**25 Des 2026, job, favorit, unggah:** dibuat atur jumlah job di Beranda, favorit, dan unggah file dengan tarik-lepas. Perlu `sql/favorit-dan-job.sql` dijalankan sebelum push. Mulai sekarang dokumen ini dikirim terpisah dari zip. Berikutnya: pasang dan coba, lalu bahas tampilan logo dan judul halaman.

**25 Des 2026, tampilan:** logo diperbesar, navbar HP dirapikan, Tambah akun jadi modal, Riwayat dikelompokkan per hari, dan ada peringatan kalau pengecek diam 1 jam atau lebih. `sql/favorit-dan-job.sql` ikut disimpan di repo. Berikutnya: pasang, coba, lalu tes 50 akun.