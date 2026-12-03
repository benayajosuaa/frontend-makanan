Integrasikan frontend website Makanan dan dashboard admin dengan API di https://makanan.fronli.my.id. Kerjakan langsung di repository frontend sampai fitur yang diminta berfungsi.

Gunakan tiga acuan berikut.
- Kode frontend saat ini adalah acuan utama untuk layout, styling, responsivitas, dan animasi.
- Screenshot homepage adalah acuan visual untuk navbar dan hero di <FirstHomePage/>.
- File `backend-we (1).md` adalah acuan untuk method, endpoint, payload, validasi, dan bentuk respons. Dokumentasi memakai localhost dengan prefix `/api/v1`. Gunakan konfigurasi frontend untuk base URL `https://makanan.fronli.my.id/api/v1` dan verifikasi dengan GET publik sebelum integrasi.

1. ATURAN UTAMA — PERTAHANKAN DESAIN YANG SUDAH SAYA BUAT

Jangan mengubah sedikit pun desain yang sudah ada di frontend client maupun dashboard admin. Ini mencakup layout, posisi elemen, ukuran gambar, crop, overlay, warna, font, spacing, border, radius, shadow, breakpoint, dan animasi. Pertahankan efek tombol saat ditekan, hover, transisi, serta perilaku buka-tutup dropdown FAQ.

Sebelum mengedit, temukan <FirstHomePage/>, halaman Tentang Kami, FAQ, Menu, sidebar admin, dan halaman admin yang sudah memiliki contoh button serta input. Periksa komponen dan class yang benar-benar digunakan. Ambil screenshot awal desktop dan mobile bila aplikasi dapat dijalankan.

Untuk komponen yang sudah ada, ganti sumber data statis dengan data API pada elemen yang sama. Pertahankan markup presentasi, className, dan logika animasinya. Contoh: bila hero sekarang memakai background-image, cukup ganti sumber gambarnya. Bila FAQ memakai komponen accordion sendiri, berikan question dan answer dari API ke komponen itu.

Untuk halaman yang belum lengkap, tambahkan hanya bagian yang dibutuhkan. Pakai ulang komponen, susunan form, tombol, input, dropdown, dan pola interaksi yang sudah ada di project. Jangan memasang UI kit, mengganti global CSS, merombak sidebar, atau membuat tema admin baru.

Seluruh perubahan kode dibatasi pada frontend. Jangan mengubah kode, konfigurasi, database, skema, endpoint, atau mekanisme autentikasi backend. Jika ada ketidaksesuaian kontrak atau kendala CORS, catat request dan kendalanya secara spesifik.

2. BANNER HOMEPAGE DAN EDITOR BANNER ADMIN

Client:
- Hubungkan `GET /banners` langsung ke <FirstHomePage/>. Komponen itu adalah tempat banner ditampilkan. Jangan membuat komponen hero lain di atas atau di bawahnya.
- Petakan `title` ke judul besar, `subtitle` ke deskripsi, `image.url` ke foto hero, serta `button_label` dan `button_url` ke teks dan tujuan tombol yang sudah ada. Gunakan `image.alt` bila elemen gambar mendukung alt.
- Pertahankan posisi teks kiri bawah, overlay foto, ukuran hero, bentuk tombol “PESAN DISINI”, dan efek tekan sesuai implementasi asli. Isi teks dan foto boleh berubah mengikuti CMS.
- API publik mengembalikan banner aktif sesuai `sort_order`. Jika hero sekarang hanya memiliki satu slot, gunakan banner aktif pertama. Jangan menambah carousel, indikator, atau tombol panah. Jika kedua field CTA bernilai null, jangan membuat tautan kosong atau tujuan pesanan palsu.

Admin:
- `GET /admin/banners` untuk daftar semua banner termasuk draft. `GET /admin/banners/{id}` untuk mengisi form edit dengan nilai saat ini.
- `POST /admin/banners` untuk tambah, `PATCH /admin/banners/{id}` untuk menyimpan perubahan, dan `DELETE /admin/banners/{id}` untuk hapus.
- Hubungkan form ke `title`, `subtitle`, `image_id`, `image_alt`, `button_label`, `button_url`, `sort_order`, dan `is_active`. Saat menambah, judul, gambar, dan teks alternatif wajib. Label dan URL tombol harus sama-sama terisi atau sama-sama kosong.
- Jika admin hanya mengubah judul, pertahankan gambar lama tanpa meminta upload ulang.

3. FAQ CLIENT DAN EDITOR FAQ ADMIN

Client:
- Ambil `GET /faqs`. Ganti array FAQ statis dengan data API. Gunakan `id` sebagai key, `question` sebagai pemicu dropdown, dan `answer` sebagai isi panel. Ikuti urutan dari API.
- Pertahankan komponen dropdown asli, termasuk ikon, area klik, state buka-tutup, dan animasinya. Jangan menggantinya dengan accordion bawaan library.

Admin:
- `GET /admin/faqs` untuk daftar. Isi form edit dari item yang dipilih karena dokumentasi tidak mencantumkan endpoint GET detail FAQ.
- `POST /admin/faqs` untuk tambah, `PATCH /admin/faqs/{id}` untuk edit, dan `DELETE /admin/faqs/{id}` untuk hapus.
- Field form adalah `question`, `answer`, `sort_order`, dan `is_active`. Pertanyaan dan jawaban wajib. FAQ tidak memakai upload gambar.

4. TENTANG KAMI DI CLIENT DAN STORY DI ADMIN

Client:
- Hubungkan halaman Tentang Kami ke `GET /stories/current`. Petakan `title` ke judul cerita, `image.url` ke slot gambar yang sudah ada, dan `paragraphs` ke area teks. Render setiap string sebagai satu paragraf dengan style paragraf asli.
- Pertahankan urutan gambar dan teks serta susunan desktop dan mobile. Jika `data: null`, tangani sebagai cerita yang belum dipublikasikan. Jangan menampilkan draft atau mengisi cerita karangan.

Admin:
- Item sidebar Story mengelola konten yang muncul di Tentang Kami. Hanya ada satu cerita. Buat editor untuk cerita tersebut.
- Ambil `GET /admin/story` agar draft juga bisa diedit. Jika `data: null`, buka form kosong dalam layout yang sama.
- Simpan dengan `PUT /admin/story`. Kirim payload lengkap setiap kali: `title`, `paragraphs`, `is_active`, `image_id`, dan `image_alt`. Saat hanya mengedit teks, sertakan kembali data gambar lama. Saat admin sengaja menghapus gambar, kirim `image_id: null` dan `image_alt: null`.
- Pertahankan urutan paragraf. API menerima 1–30 paragraf tidak kosong. Gunakan pola textarea/input yang sudah tersedia di admin.

5. MENU CLIENT DAN EDITOR MENU ADMIN

Client:
- Hubungkan `GET /menus` ke halaman atau section Menu. Jika desainnya sudah ada, isi slot yang tersedia. Jika baru sebagian, lengkapi dengan meniru komponen frontend yang paling serupa untuk kartu, gambar, nama makanan, harga, dan tombol. Jangan membuat katalog dengan gaya baru.
- Gunakan `name`, `description`, `category`, `price`, `image.url`, `image.alt`, dan `is_available`. Format `price` dalam rupiah. Jika sudah ada kontrol pencarian atau kategori, hubungkan ke `q` dan `category=makanan|minuman`.
- Menu aktif yang `is_available: false` tetap tampil. Tunjukkan “Habis” memakai pola status atau tombol yang sudah ada dan nonaktifkan aksi pesan. Jangan memfilter item habis dari daftar secara default.

Admin:
- `GET /admin/menus` untuk daftar termasuk menu nonaktif. Isi form edit dari item terpilih. Dokumentasi tidak mencantumkan `GET /admin/menus/{id}`.
- `POST /admin/menus` untuk tambah, `PATCH /admin/menus/{id}` untuk edit, dan `DELETE /admin/menus/{id}` untuk hapus.
- Field form adalah `name`, `description`, `category`, `price`, `image_id`, `image_alt`, `is_available`, `is_active`, dan `sort_order`. Kirim `price` sebagai integer rupiah lebih dari nol. Nilai kategori hanya `makanan` atau `minuman`.
- Pisahkan arti kedua status di form. “Tampil di website” mengatur `is_active`. “Tersedia untuk dipesan” mengatur `is_available`. Admin harus bisa menandai menu habis tanpa menariknya dari katalog.

6. ITEM IMAGE DI SIDEBAR DAN UPLOAD GAMBAR

- Pakai layout admin yang ada untuk pemilihan file dan preview. Upload melalui `POST /admin/uploads` dengan FormData berisi `file` dan `purpose`. Nilai purpose harus `banner`, `story`, atau `menu`, sesuai tempat gambar digunakan.
- Terima JPEG, PNG, atau WebP hingga 5 MB. Biarkan browser menetapkan Content-Type beserta boundary untuk FormData.
- Setelah upload berhasil, gunakan `data.id` sebagai `image_id` saat menyimpan Banner, Story, atau Menu. Untuk preview, gabungkan URL relatif `/uploads/...` dengan origin `https://makanan.fronli.my.id`, tanpa `/api/v1`.
- Dokumentasi hanya menyediakan upload dan `DELETE /admin/uploads/{id}`. Tidak tersedia `GET /admin/uploads`, endpoint galeri, atau endpoint edit file. Jangan mengarang endpoint untuk mengisi halaman Image. Jika desain Image memiliki daftar, gunakan referensi gambar dari banner, story, dan menu, dengan keterangan yang sesuai bahwa itu gambar yang digunakan konten.
- Mengganti gambar pada konten dilakukan dengan upload baru lalu menyimpan `image_id` baru pada konten terkait. Hindari menghapus file lama secara otomatis. Jika admin memilih hapus dan server memberi `409`, tampilkan bahwa gambar masih digunakan.

7. SIDEBAR, SESI, DAN FITUR LAIN YANG SUDAH ADA

- Periksa seluruh item sidebar aktual. Pastikan Banner, FAQ, Image, Menu, dan Story masing-masing membuka konten admin yang tepat. Jika beberapa item masih menunjuk ke `/dashboard` yang sama, perbaiki tujuan navigasinya saja. Pertahankan label, urutan, ukuran, warna, posisi, dan efek klik sidebar.
- Gunakan session cookie HttpOnly `session_token`. Pada fetch browser gunakan `credentials: 'include'`. Hubungkan form login ke `POST /auth/login`, cek pengguna aktif melalui `GET /auth/me` pada `data.user`, dan hubungkan tombol logout yang sudah ada ke `POST /auth/logout`. Gunakan role `admin` untuk akses tampilan dashboard. Jangan membuat Bearer token atau menyimpan token di localStorage.
- Jika alur daftar sudah ada, hubungkan ke `POST /auth/register`, `POST /auth/verify-otp`, dan `POST /auth/resend-otp`. Registrasi membutuhkan verifikasi email sebelum login.
- Jika repo sudah memiliki UI ulasan, hubungkan daftar publik ke `GET /ratings`, ulasan untuk pesanan selesai ke `POST /orders/{id}/rating`, dan moderasi admin ke `GET /admin/ratings` serta `PATCH /admin/ratings/{id}`.
- Jika repo sudah memiliki UI pemesanan dan pembayaran, gunakan `POST /orders/quote` untuk total dari server, `POST /orders` untuk membuat pesanan, `GET /orders` dan `GET /orders/{id}` untuk riwayat/detail, `POST /orders/{id}/payment` untuk QRIS, `POST /orders/{id}/payment/sync` untuk cek status, `POST /orders/{id}/cancel` untuk pembatalan, dan `GET /orders/{id}/pickup-code` untuk kode pengambilan. Untuk retry pembuatan pesanan yang sama, gunakan kembali Idempotency-Key yang sama.
- Jika ada UI pesanan admin, gunakan `GET /admin/orders` dan `GET /admin/orders/{id}` untuk daftar/detail, `PATCH /admin/orders/{id}/status` untuk alur paid → preparing → ready, `POST /admin/orders/{id}/complete` untuk verifikasi kode pengambilan, dan `POST /admin/orders/{id}/payment/sync` untuk sinkronisasi pembayaran. Webhook Midtrans hanya dipanggil oleh Midtrans.
- Keberadaan endpoint tambahan tidak menjadi alasan untuk menambah item sidebar atau layar transaksi baru di luar fitur yang diminta.

8. PENANGANAN DATA DAN KRITERIA SELESAI

- Gunakan helper API yang sudah ada jika sesuai. Dukung kedua format respons dalam dokumentasi. Baca `data` dan `meta`, tangani `success: false` maupun `error.message`/`error.fields`, dan perlakukan `204` sebagai sukses tanpa parsing JSON.
- Untuk list, perhatikan `page`, `per_page`, dan `meta.total_pages` supaya item di luar halaman pertama tetap dapat diakses melalui pola navigasi yang sudah ada. Untuk PATCH kirim hanya field yang berubah. Untuk PUT Story kirim seluruh isi cerita.
- Saat form edit dibuka, tampilkan nilai saat ini. Saat simpan gagal, pertahankan input admin dan tampilkan pesan di dekat field atau di area pesan yang sudah tersedia. Setelah simpan berhasil, perbarui daftar admin dan pastikan halaman publik mengambil data terbaru sesuai status aktif. Cegah submit ganda tanpa menghilangkan efek tekan tombol.
- Jalankan typecheck, lint, dan build yang tersedia di repo. Bandingkan tampilan sebelum dan sesudah pada viewport serta konten yang sama. Periksa langsung efek tekan tombol, animasi FAQ, posisi hero, dan layout admin. Uji penyimpanan memakai data uji di lingkungan yang sesuai. Jangan menghapus atau menimpa konten produksi untuk pengujian.
- Di akhir, laporkan secara ringkas: fitur → komponen/halaman → endpoint yang dipakai → hasil verifikasi. Bedakan fitur yang benar-benar diuji di browser dari fitur yang baru lolos build atau belum dapat diuji karena sesi admin, CORS, atau akses API.