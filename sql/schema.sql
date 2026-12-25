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

-- Simpan satu kelompok hasil sekaligus (semua berhasil atau semua batal)
create function simpan_hasil(p_job int, p_putaran bigint, p_selesai boolean, p_hasil jsonb)
returns bigint language plpgsql as $$
declare
  r record;
  pid bigint := p_putaran;
begin
  if pid is null then
    insert into putaran(job, mulai) values (p_job, now()) returning id into pid;
  end if;

  for r in select * from jsonb_to_recordset(p_hasil) as x(id bigint, status text, nama_tampil text)
  loop
    if r.status = 'gagal' then
      -- status tidak diketahui: live tidak dianggap selesai
      update akun set gagal_beruntun = gagal_beruntun + 1, terakhir_dicek = now() where id = r.id;
    else
      update akun set
        sedang_live = (r.status = 'live'),
        gagal_beruntun = 0,
        terakhir_dicek = now(),
        terakhir_live = case when r.status = 'live' then now() else terakhir_live end,
        nama_tampil = coalesce(r.nama_tampil, nama_tampil),
        nama_diperbarui = case when r.nama_tampil is null then nama_diperbarui else now() end
      where id = r.id;

      if found and r.status = 'live' then
        insert into riwayat_live(akun_id, mulai) values (r.id, now())
        on conflict (akun_id) where selesai is null do nothing;
      elsif r.status = 'offline' then
        update riwayat_live set selesai = now() where akun_id = r.id and selesai is null;
      end if;
    end if;
  end loop;

  update putaran set
    jumlah_dicek = jumlah_dicek + jsonb_array_length(p_hasil),
    jumlah_gagal = jumlah_gagal + (select count(*) from jsonb_array_elements(p_hasil) e where e->>'status' = 'gagal'),
    selesai = case when p_selesai then now() else selesai end
  where id = pid;

  return pid;
end $$;

-- Hanya server (secret key) yang boleh mengakses
grant usage on schema public to service_role;
grant all on akun, riwayat_live, putaran to service_role;
revoke execute on function simpan_hasil(int, bigint, boolean, jsonb) from public, anon, authenticated;
grant execute on function simpan_hasil(int, bigint, boolean, jsonb) to service_role;
