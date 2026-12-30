# XRUL AI — Mobile / PWA

Versi ini bisa di-hosting di Vercel dan ditambahkan ke Home Screen iPhone sebagai web app.

## Deploy dari HP
1. Buat akun GitHub dan Vercel.
2. Upload isi folder project ini ke repository GitHub baru.
3. Di Vercel, pilih **Add New → Project**, lalu import repository tersebut.
4. Di Project Settings → Environment Variables, tambahkan:
   - Name: `COARENA_API_KEY`
   - Value: API key Coarena BARU milikmu.
5. Tekan Deploy. Setelah selesai, buka alamat `.vercel.app` yang diberikan.

## Tambahkan ke iPhone
1. Buka link website di Safari.
2. Tekan tombol Share.
3. Pilih **Add to Home Screen**.
4. Tekan Add. Ikon XRUL AI akan muncul di layar utama.

## Keamanan
Jangan commit file `.env`. Simpan API key hanya sebagai Environment Variable di Vercel. Karena key sebelumnya dibagikan di percakapan, revoke/rotate key lama dan pakai key baru.
