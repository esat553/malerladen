insert into storage.buckets (id, name, public)
values ('malerimages', 'malerimages', true)
on conflict (id) do update
set public = excluded.public;
