-- Jalankan sekali di Supabase SQL Editor, SEBELUM push kode baru.
alter table akun add column if not exists favorit boolean not null default false;

create table if not exists pengaturan (
  id integer primary key default 1 check (id = 1),
  jumlah_job integer not null default 2 check (jumlah_job between 1 and 3)
);
insert into pengaturan (id) values (1) on conflict do nothing;
alter table pengaturan enable row level security;
grant all on pengaturan to service_role;
