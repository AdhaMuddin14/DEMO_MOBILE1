# BOOKLIST — ThinkCook-inspired redesign

## Arah adaptasi
ThinkCook digunakan sebagai referensi pola aplikasi: navigasi tab bawah dengan ikon aktif/nonaktif, halaman yang dipisah berdasarkan tugas pengguna, kartu konten, pencarian, favorit, detail, profil, dan keadaan loading/kosong/error. Identitas resep tidak disalin; seluruh konten dan alur disesuaikan menjadi aplikasi buku.

## Perubahan struktur dan pengalaman pengguna
- Navigasi utama menjadi Beranda, Aktivitas, Favorit, Perangkat, dan Profil dengan Ionicons.
- Beranda menjadi dashboard katalog buku dengan sapaan pengguna, pencarian, ringkasan koleksi/favorit, rekomendasi, cover buku, dan daftar buku.
- Pencarian dipisah ke halaman khusus dan memfilter judul, penulis, serta kategori.
- Favorit disimpan lokal dengan `expo-secure-store` agar tetap tersedia setelah aplikasi dibuka ulang pada perangkat native.
- Detail buku menampilkan cover, penulis, kategori, tahun, dan ketersediaan.
- Profil memusatkan informasi akun, akses perangkat, Secure Vault, dan logout.
- Akses dokumen/media serta sensor dipusatkan pada tab Perangkat.
- Fitur pengelolaan tugas koleksi dan sinkronisasi realtime Supabase dipertahankan pada tab Aktivitas.
- Halaman Explore lama diarahkan ke pencarian; komponen tab starter Expo yang tidak dipakai dihapus.

## Fitur dan layanan yang dipertahankan
- Autentikasi Supabase dan pemulihan sesi.
- Data tugas koleksi, operasi tambah/ubah/hapus, dan realtime Supabase.
- Open Library API untuk katalog buku; data cover menggunakan `cover_i` bila tersedia.
- Secure Vault, akses dokumen/media, kamera, lokasi, dan sensor sesuai komponen sumber.
- Layanan lampiran buku, tipe database, dan konfigurasi Supabase yang sudah ada.

## Konfigurasi lokal
Buat/salin `.env` di folder yang sama dengan `package.json`, berisi nilai Supabase milik project. File `.env` tidak disertakan dalam ZIP.

## Jalankan dan periksa
```powershell
npm install
npx expo lint
npx tsc --noEmit
npx expo-doctor
npx expo start -c
```

## Catatan pengujian
Source telah diperiksa untuk sintaks TypeScript/TSX. Pemeriksaan penuh lint, type-check dengan dependency lengkap, dan uji runtime Android/iOS tetap perlu dijalankan di komputer pemilik project. Fitur notifikasi belum boleh dianggap selesai hanya karena paket `expo-notifications` tersedia; source awal yang diterima belum memiliki implementasi alur permission/token/notifikasi yang lengkap.
