-- Jalankan sekali sahaja di Supabase SQL Editor.
-- Admin dibenarkan membaca dan mengemas kini booking hanya apabila emel sesi ialah faitwofilm@gmail.com.
-- Polisi INSERT awam sedia ada untuk pelanggan dikekalkan.

alter table public.bookings enable row level security;

drop policy if exists "studio_admin_read_bookings" on public.bookings;
create policy "studio_admin_read_bookings"
on public.bookings for select
to authenticated
using (lower(coalesce(auth.jwt() ->> 'email','')) = 'faitwofilm@gmail.com');

drop policy if exists "studio_admin_update_bookings" on public.bookings;
create policy "studio_admin_update_bookings"
on public.bookings for update
to authenticated
using (lower(coalesce(auth.jwt() ->> 'email','')) = 'faitwofilm@gmail.com')
with check (lower(coalesce(auth.jwt() ->> 'email','')) = 'faitwofilm@gmail.com');


-- GRANT diperlukan selain RLS policy supaya role authenticated boleh akses jadual.
grant select, update on table public.bookings to authenticated;
