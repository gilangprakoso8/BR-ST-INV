# Catatan informasi aplikasi

## Penjelasan struktur folder

1. config: Konfigurasi koneksi database.
2. collectors: mengambil data dari sumber BEI.
3. services : mengolah dan menyimpan data.
4. utils: fungsi bantuan seperti membaca csv dan lain-lain.
5. data/imports: menyimpan file hasil export BEI.
6. Index.js: entry point aplikasi.
7. database: untuk menyimpan QUERY SQL
8. Testing: file-file testing
9. Jobs: untuk menyimpan file job scheduler
10. indicators: engine teknikal analisis stocks

## Tahapan project saat ini

1. data master saham dan klasifikasi
   (Selesai)
2. Screener snapshot collector
   (Selesai)
3. Daily price API service dan normalizer
   (Selesai)
4. Daily price collector dan watchlist
   (Selesai)
5. Weekly scheduler
   (Selesai)
6. Technical indicator
   (Selesai)
7. stock screening engine
   (Sedang di kerjakan)
