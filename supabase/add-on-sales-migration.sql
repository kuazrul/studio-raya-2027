-- Add-on jualan bagi setiap booking Studio Raya 2027.
alter table public.bookings
  add column if not exists add_on_amount numeric(10,2) not null default 0;

grant select, update on table public.bookings to authenticated;
