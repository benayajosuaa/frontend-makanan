# Hasil integrasi API — 2 Desember 2026

Integrasi frontend telah ditambahkan. Keberhasilan transaksi dan sesi cookie belum terbukti end-to-end. Tidak ada order, pembayaran, registrasi, upload, atau perubahan konten uji yang dikirim ke production.

## Pembaruan perbaikan cookie localhost

Akses API kini melalui route same-origin `/api/backend/[...path]`. Browser tidak lagi memanggil domain backend langsung, termasuk bila environment lama `NEXT_PUBLIC_API_BASE_URL` masih berisi URL production. Next.js meneruskan Cookie session_token ke backend dan Set-Cookie kembali sebagai cookie host frontend: Domain backend dihapus, Path menjadi `/`, HttpOnly tetap dipakai. Secure hanya disesuaikan pada HTTP loopback dalam mode development; production mempertahankan Secure. Mutasi harus memiliki Origin yang sama dengan frontend. Redirect backend tidak diteruskan, termasuk `file:///`.

Konfigurasi saat ini: `API_BACKEND_BASE_URL=https://makanan.fronli.my.id/api/v1` (server-only), `NEXT_PUBLIC_API_ORIGIN=https://makanan.fronli.my.id` (origin gambar). Lihat `.env.example`. Backend masih perlu menerima Origin frontend untuk pemeriksaan origin/CSRF, tetapi browser tidak lagi memerlukan credentialed CORS ke backend. Setelah memperbarui kode, restart dev server dan coba login ulang.

Tujuh tes proxy tambahan mencakup login → forwarding cookie ke me, cookie production, logout 204, penolakan origin lain, validasi path, multipart/idempotency/Retry-After, dan penolakan redirect. Total 23 tes lolos. Build Webpack dan typecheck lolos; lint tanpa error (tujuh warning lama). Smoke test proxy aktual ke backend: GET menu 200 dan auth/me tanpa sesi 401, keduanya no-store. Tes sesi memakai upstream simulasi; login nyata dengan akun pengguna belum dijalankan. Tidak ditemukan URL file:/// pada source aplikasi; penyebab pesan debugger tersebut belum direproduksi di browser.

Bagian berikut mencatat hasil integrasi awal; keterangan akses API langsung dan konfigurasi environment di sana telah digantikan oleh pembaruan ini.

## Acuan dan batas kontrak

`docs/gabungin-api.md` menjadi instruksi utama. Berkas itu merujuk `backend-we.md`, tetapi berkas kontrak tersebut tidak ada di workspace. Rincian payload yang tersedia di `docs/listapi.md` digunakan sementara. Dokumen tersebut menyatakan kontraknya masih usulan, memakai Snap dan role `customer`, serta OTP pada setiap login. Instruksi terbaru menyebut QRIS, role `client`, OTP registrasi, dan login yang langsung menerbitkan sesi. Frontend mengikuti alur registrasi → OTP → login; tetap memahami challenge login bila backend mengembalikannya, serta menerima role `client` dan `customer` untuk kompatibilitas.

Payload OTP menggunakan `challenge_id` bila backend memberikan challenge; bila tidak, menggunakan `email` dan `otp`. Ini perlu dikonfirmasi dengan kontrak deployment, bukan dianggap telah terbukti.

## Peta fitur dan verifikasi

Semua endpoint pada tabel relatif terhadap `/api/v1`.

| Halaman/fitur | Endpoint | Implementasi dan bukti verifikasi |
| --- | --- | --- |
| `/`, `/home`: banner | GET `/banners` | API menggantikan dummy; GET production 200 dengan `success: true`, `data: []`, dan meta. CTA path internal aman ditampilkan. |
| Beranda: FAQ, rating | GET `/faqs`, `/ratings` | GET production 200, daftar kosong; pagination dan filter skor rating tersedia. |
| Beranda, `/tentang-kami`: cerita | GET `/stories/current` | GET production 200 `data: null`; empty state eksplisit, gambar opsional. |
| `/menu` | GET `/menus` | GET production 200 daftar kosong. Pencarian, kategori, pagination, rupiah, alt gambar, fallback gambar, dan tombol nonaktif untuk menu habis telah diimplementasikan; data menu nyata belum tersedia untuk uji visual. |
| `/register`, `/login` | POST `/auth/register`, `/auth/otp/verify`, `/auth/otp/resend`, `/auth/login`; GET `/auth/me`; POST `/auth/logout` | Form, error field, cooldown resend, guard role, logout dan pemeriksaan sesi saat refresh diimplementasikan. GET me tanpa login terbukti 401. Login/cookie dan OTP belum diuji dengan akun. |
| `/keranjang` | POST `/orders/quote`, `/orders` | Quote resmi sebelum konfirmasi, rincian harga backend, pencegahan request paralel dan idempotency key per payload. Keranjang di localStorage; key/payload retry di sessionStorage. Unit test penggunaan ulang key lolos. Belum membuat order production. |
| `/pesanan`, `/pesanan/[id]` | GET `/orders`, `/orders/{id}`; POST `/orders/{id}/cancel` | Riwayat, pagination, filter status, detail, pembatalan eligible dan cancellation_pending diimplementasikan. Belum diuji dengan akun. |
| Pembayaran | POST `/orders/{id}/payment`, `/orders/{id}/payment/sync`; GET detail | HTTP 202 PAYMENT_INITIALIZING, termasuk envelope error, dipahami sebagai pending (unit test lolos). QR SVG dirender dari `qr_string`, gambar QR dari URL yang dikembalikan, atau tautan pembayaran HTTPS. Bentuk QR deployment belum terkonfirmasi. Detail memulihkan payment setelah reload. Poll sync serial setiap 10 detik, maksimal 24 percobaan, berhenti pada status final, 401/403/429, atau meninggalkan halaman; request sync dibatalkan pada cleanup. Tidak pernah menetapkan lunas dari browser. |
| Pickup, rating pelanggan | GET `/orders/{id}/pickup-code`; POST `/orders/{id}/rating` | Kode hanya dalam state memori dan hanya diminta saat eligible. Rating hanya pada completed. Unit test guard pickup/refund/review/terminal lolos; serah terima dan rating nyata belum diuji. |
| `/banner`, `/faq`, `/edit-menu` | GET/POST `/admin/banners`, `/admin/faqs`, `/admin/menus`; PATCH/DELETE `/{id}` | CRUD, pencarian, status aktif, pagination; menu juga kategori dan ketersediaan. PATCH hanya mengirim perubahan. Mutasi belum diuji production. |
| `/story` | GET/PUT `/admin/story` | Cerita tunggal, paragraf, payload PUT lengkap, unlink gambar. Belum diuji dengan admin. |
| Upload | POST `/admin/uploads` | FormData file/purpose, validasi JPEG/PNG/WebP maksimal 5 MB, hasil ID dipakai sebagai image_id. Tidak mengatur boundary manual (unit test lolos). Belum melakukan upload production. |
| `/admin-orders`, `/admin-orders/[id]` | GET `/admin/orders`, `/admin/orders/{id}`; POST `/payment/sync`; PATCH `/status`; POST `/complete` | Daftar/filter/pagination/detail, paid → preparing → ready, dan complete memakai kode string empat digit. Error field, kode, percobaan tersisa dan Retry-After ditampilkan. Unit test transisi status lolos; belum diuji admin nyata. |
| `/rating` | GET `/admin/ratings`; PATCH `/admin/ratings/{id}` | Filter status/skor/order_id, moderasi pending/published/hidden, alasan wajib saat hidden. Tidak mengubah skor/komentar pelanggan. Belum diuji admin nyata. |
| `/hubungin-kami` | Tidak ada endpoint dalam dokumen | Tombol kirim dinonaktifkan dengan penjelasan; tidak ada sukses palsu. |

## Pemeriksaan teknis

- `npm run typecheck`: lolos.
- `npm run lint`: lolos tanpa error; tujuh warning variabel/import tidak terpakai pada komponen lama dan referensi desain rating.
- `npm test`: 16 tes lolos. Cakupan: dua envelope, meta, 204, error field, Retry-After, error top-level, 202 pembayaran, credentials, FormData, URL upload, error jaringan/JSON, idempotency, pickup dan transisi admin.
- `npm run build -- --webpack`: lolos; semua route termasuk detail dinamis dapat dibangun. Loading boundary disediakan untuk detail agar sesuai Cache Components Next.js 16.4.5.
- `npm run build` dengan Turbopack: terhalang pembatasan port internal lingkungan ini. Percobaan awal tanpa akses jaringan juga gagal mengambil Google Fonts. Webpack merupakan fallback yang telah diverifikasi, bukan bukti bundler default telah lolos.
- Smoke test server produksi lokal: 17 route mengembalikan HTTP 200, termasuk shell detail dinamis pelanggan/admin. Ini hanya memverifikasi render HTTP, bukan hydration, sesi atau transaksi backend.
- Browser otomatis tidak dapat dibuka karena browser access host unavailable. Tampilan setelah hydration dan persistensi sesi setelah refresh belum diverifikasi secara visual.
- Preflight OPTIONS `/orders` untuk Origin `http://localhost:3000` terbukti 204, Allow-Credentials true, dan mengizinkan `content-type,idempotency-key`. Hal ini belum membuktikan cookie sesi diterima browser.

## Konfigurasi deploy

1. Salin `.env.example` ke konfigurasi environment frontend. `NEXT_PUBLIC_API_BASE_URL=https://makanan.fronli.my.id/api/v1` dibaca ketika build. Origin gambar diambil dari origin API, tanpa `/api/v1`.
2. Frontend memanggil backend langsung dengan `credentials: include`. Tidak ada proxy, Bearer token, atau penyimpanan token autentikasi di localStorage/sessionStorage.
3. Backend harus mengizinkan origin frontend aktual secara eksplisit, credentialed CORS, header Content-Type dan Idempotency-Key, serta mengekspos Retry-After agar JavaScript lintas origin dapat membacanya. Preflight localhost belum menguji origin deploy lain.
4. Cookie `session_token` harus HttpOnly dan Secure di production. Bila frontend dan backend berbeda site (misalnya localhost ke backend production), SameSite=Lax tidak cukup untuk fetch lintas site; backend memerlukan konfigurasi cookie yang sesuai (umumnya SameSite=None; Secure), dan pembatasan third-party cookie browser tetap perlu diperiksa. Deployment HTTPS pada site yang sama atau proxy same-origin yang diverifikasi menjadi opsi bila cookie lintas site diblokir.
5. Tidak ada klaim penerusan Cookie/Set-Cookie via proxy karena integrasi ini tidak memakai proxy. Pastikan backend memeriksa origin/CSRF untuk mutasi cookie. Endpoint/token CSRF tambahan belum diberikan dalam kontrak yang tersedia.
6. Bila lingkungan build membatasi Turbopack, gunakan `npm run build -- --webpack`. Google Fonts memerlukan akses jaringan saat build sesuai konfigurasi font proyek yang sudah ada.

## Gap dan skenario yang masih diperlukan

- Sediakan `backend-we.md` atau kontrak deployment yang setara untuk mengonfirmasi payload OTP, struktur QRIS dan payment pada detail, query tanggal order, dan aturan upload delete.
- API publik kosong sehingga rendering konten nyata, alt image dan menu habis belum dapat diamati melalui browser.
- GET admin/pelanggan dan semua mutasi belum diverifikasi dengan akun; otorisasi tetap tanggung jawab backend. Tes unit menggunakan mock dan tidak membuktikan backend berfungsi.
- Login → refresh → me, logout → sesi dicabut, OTP salah/resend/rate limit harus diuji dengan akun uji.
- Checkout → QRIS pending/paid → preparing → ready → pickup → rating, timeout/retry order, pembatalan pending, kode salah/lock dan moderasi harus diuji di sandbox/staging.
- Endpoint penghapusan upload tidak ada pada `listapi.md`; unlink gambar cerita tidak menghapus berkas upload. DELETE upload dan konflik gambar terpakai belum diimplementasikan karena kontraknya tidak tersedia.
- Filter tanggal order belum dibuat karena nama/query dan format tanggal tidak dijelaskan; filter q, order_status, payment_status, requires_review dan pagination tersedia.
- Tidak ada endpoint kontak, permintaan menu khusus, statistik dashboard atau resolusi refund/review. Dashboard menautkan fitur yang tersedia; tidak menampilkan statistik dummy.
- Frontend tidak memanggil webhook Midtrans.

## Berkas utama

- `src/lib/api.ts`: client API, error, URL gambar, rupiah, Retry-After.
- `src/lib/order-state.ts`: idempotency dan aturan aksi order.
- `src/components/api/common.tsx`, `session.tsx`, `auth.tsx`, `public.tsx`, `orders.tsx`, `admin.tsx`: integrasi UI.
- Route publik dan admin terkait di `src/app`, berikut route baru keranjang, pesanan, admin-orders dan loading detail.
- `.env.example`, `eslint.config.mjs`, `package.json`, `package-lock.json`, `tests/`: konfigurasi dan verifikasi.
- `src/components/api/rating-design-reference.tsx`: salinan perubahan lokal halaman rating sebelum integrasi; tidak digunakan sebagai data produksi.
- `AGENTS.md`: blok tambahan dihasilkan otomatis oleh Next.js saat server dev dijalankan.

Perubahan lokal awal pada `docs/listapi.md`, `docs/gabungin-api.md`, dan `docs/schemadatabase.md` dipertahankan.
