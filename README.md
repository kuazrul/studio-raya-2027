# Studio Raya 2027 Booking

Aplikasi tempahan pelanggan untuk Studio Raya 2027.

## Tetapan
- Tarikh: 10 Februari hingga 10 Mac 2027
- Masa operasi: 10:00 pagi hingga 10:00 malam
- Slot: setiap 30 minit, satu keluarga bagi setiap slot
- Harga paparan: RM150
- Tiada deposit dan tiada bayaran semasa booking
- Tempahan berstatus `pending_confirmation` sehingga admin mengesahkan

## Sambungan Supabase
Tetapkan environment variables berikut pada platform hosting:
- `VITE_SUPABASE_URL` = Project URL Supabase
- `VITE_SUPABASE_ANON_KEY` = Publishable key Supabase

Jangan gunakan atau dedahkan Secret key / service_role key dalam aplikasi browser.

## Pembangunan setempat
1. `npm install`
2. Salin `.env.example` kepada `.env`
3. Isi URL dan Publishable Key dalam `.env`
4. `npm run dev`

## Penting
Pastikan SQL schema yang disediakan untuk projek ini telah berjaya dijalankan dalam Supabase. Jangan gunakan aplikasi untuk tempahan sebenar sebelum sambungan database diuji.
