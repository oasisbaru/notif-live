-- Jalankan sekali di Supabase SQL Editor. 20:00 UTC = 03:00 WIB.
create extension if not exists pg_cron;
select cron.schedule('hapus-data-lama', '0 20 * * *', $$
  delete from riwayat_live where selesai < now() - interval '14 days';
  delete from putaran where mulai < now() - interval '14 days';
$$);
