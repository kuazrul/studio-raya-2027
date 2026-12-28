alter table public.bookings
  add column if not exists payment_status text not null default 'unpaid',
  add column if not exists gallery_link_status text not null default 'pending';

alter table public.bookings
  drop constraint if exists bookings_payment_status_check,
  add constraint bookings_payment_status_check
    check (payment_status in ('unpaid','paid'));

alter table public.bookings
  drop constraint if exists bookings_gallery_link_status_check,
  add constraint bookings_gallery_link_status_check
    check (gallery_link_status in ('pending','done'));

grant select, update on table public.bookings to authenticated;
