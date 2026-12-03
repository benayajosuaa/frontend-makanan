# Skema Database Website Makanan

Dokumen ini merupakan rancangan database berdasarkan frontend di `src/app`, komponen homepage, sidebar admin, dan alur di [listapi.md](./listapi.md). Dokumen ini belum berupa migration yang dijalankan. Pilihan rancangan: database relasional PostgreSQL; backend/ORM belum ditentukan oleh frontend.

## 1. Ruang lingkup dan keputusan rancangan

- Pengguna hanya memiliki dua role: **`client` dan `admin`**. Istilah pelanggan/customer pada `listapi.md` berarti pengguna ber-role `client`, bukan role ketiga. Pengunjung tanpa login bukan record/role pengguna.
- Satu tabel `users` untuk kedua role. Tidak diperlukan tabel kasir, staf dapur, kurir, merchant, superadmin, atau role/permission dinamis.
- Pemesanan memerlukan login client; pesanan diambil langsung. Belum mencakup delivery, alamat pengiriman, meja, voucher, dan stok kuantitatif.
- Keranjang disimpan di frontend dan dipertahankan saat login. Quote hanya perhitungan; keduanya tidak memerlukan tabel pada MVP.
- Pembayaran melalui Midtrans Snap. FAQ saat ini menyebut QRIS; metode yang diaktifkan di Snap diatur integrasi, bukan tabel role atau tabel pesanan baru.
- Frontend saat ini sebagian besar memakai data hardcoded dan tombol placeholder. Tabel transaksi mengikuti kontrak usulan `listapi.md`, walaupun layar checkout/pesanan belum tersedia.
- Testimoni manual admin dipisahkan dari ulasan pesanan client karena frontend admin memang menyediakan nama, keterangan/asal, skor desimal, dan teks testimoni. Ini perlu endpoint tambahan yang disebut pada bagian 11.

## 2. Pemetaan frontend ke tabel

| Halaman/fitur yang ditinjau | Tabel |
| --- | --- |
| `/register`, `/login`, keluar dari sidebar | `users`, `auth_sessions` |
| Admin `/banner`, hero `home-1` | `banners`, `uploads` |
| Admin `/faq`, accordion `home-4` | `faqs` |
| Admin `/story`, `/tentang-kami` | `stories`, `story_paragraphs`, `uploads` |
| Admin `/edit-menu`, publik `/menu` | `menus`, `uploads` |
| Admin `/rating`, slider testimoni `home-2` | `testimonials`; ulasan transaksi di `ratings` |
| Checkout, Snap, riwayat pesanan, pengambilan dari `listapi.md` | `orders`, `order_items`, `payment_attempts`, `payment_adjustments`, `pickup_verifications` |
| Histori admin dan status transaksi | `order_status_histories`, `audit_logs` |
| Webhook, request berulang, rekonsiliasi | `payment_webhook_events`, `idempotency_keys` |
| Admin `/dashboard` | Agregasi tabel transaksi/menu/ulasan; tidak perlu tabel dashboard |
| Form `/hubungin-kami` | `contact_messages` sebagai ekstensi bila form disimpan backend |
| Lokasi `home-3`, alamat footer, CTA `home-5` | Masih konten statis; tidak memerlukan tabel MVP karena belum ada pengelolaannya |

## 3. Konvensi kolom dan relasi

- `PK`: primary key; `FK`: foreign key; `UQ`: unique; `NN`: wajib/non-null. Field bertanda opsional boleh `NULL`; selain itu wajib kecuali ditulis berbeda.
- Semua `id` memakai `uuid` yang dihasilkan backend/database. Semua waktu memakai `timestamptz`, disimpan sebagai waktu UTC, ditampilkan di `Asia/Jakarta`.
- **Setiap tabel** memiliki `id uuid PK` dan `created_at timestamptz NN DEFAULT now()`. Kolom tambahan dicantumkan di tabel masing-masing.
- Setiap tabel yang dapat diubah memiliki `updated_at timestamptz NN DEFAULT now()`; backend/trigger memperbaruinya, karena default saja tidak otomatis mengikuti UPDATE.
- Kelompok konten **`uploads`, `banners`, `faqs`, `stories`, `menus`, `testimonials`** memiliki kolom bersama: `created_by uuid NN FK users`, `updated_by uuid NULL FK users`, `deleted_at timestamptz NULL`, `deleted_by uuid NULL FK users`, serta `updated_at`. Aktor perubahan konten wajib admin melalui service backend. Seed konten memakai akun admin internal.
- Uang memakai `bigint` rupiah bulat; tidak menyimpan `Rp`, pemisah ribuan, float, atau nilai sen. `currency char(3)` bernilai `IDR`.
- Semua FK secara default **`ON DELETE RESTRICT`**. Konten dan akun dinonaktifkan/soft delete; histori transaksi tidak ikut terhapus. Pengecualian penghapusan teknis dijelaskan pada bagian 9.
- `CHECK` enum ditulis sebagai daftar nilai; boleh diimplementasikan memakai tipe enum PostgreSQL atau `text` dengan CHECK. Role tetap hanya dua nilai.
- Validasi lintas tabel, otorisasi role, dan transisi status memerlukan transaksi backend/trigger; FK/CHECK per baris saja tidak mencukupi.

## 4. Akun dan autentikasi

### 4.1 `users`

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| name | varchar(150) | NN, tidak kosong |
| email | varchar(254) | NN; normalisasi trim/lowercase; UQ `lower(email)` |
| password_hash | text | NN; hash password, bukan enkripsi/plaintext |
| role | varchar(10) | NN DEFAULT `client`; CHECK IN (`client`, `admin`) |
| is_active | boolean | NN DEFAULT true |
| last_login_at | timestamptz | Opsional |
| updated_at | timestamptz | NN |
| deleted_at | timestamptz | Opsional, soft delete akun |

Registrasi publik selalu menetapkan `client`; abaikan/tolak role dari body. Admin disediakan lewat seed/proses internal. `password_confirmation` hanya validasi request, tidak disimpan. Label login frontend menyebut username/email tetapi form registrasi dan API hanya menyediakan email; rancangan ini memakai login email tanpa kolom username. Telepon disimpan pada snapshot order karena belum menjadi field profil frontend. Jangan menghapus akun secara fisik ketika masih direferensikan histori.

### 4.2 `auth_sessions`

Pilihan kontrak awal: session cookie HttpOnly dengan proteksi CSRF pada perubahan data.

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| user_id | uuid | NN FK users |
| token_hash | text | NN UQ; hanya digest token acak berentropi tinggi |
| expires_at | timestamptz | NN |
| last_seen_at | timestamptz | Opsional |
| revoked_at | timestamptz | Opsional; diisi saat logout |

Cookie memuat token mentah, database menyimpan digest. Session expired/revoked ditolak. Indeks `(user_id, expires_at)` dan `expires_at` untuk cleanup. Bila backend memilih mekanisme auth lain, tabel ini dapat diganti mengikuti provider auth; jangan menerapkan dua kontrak frontend sekaligus.

## 5. Konten yang dikelola admin

### 5.1 `uploads`

Tambahkan kolom bersama konten pada bagian 3.

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| purpose | varchar(10) | NN; `banner`, `story`, `menu` |
| storage_key | text | NN UQ; lokasi file di object storage/filesystem |
| mime_type | varchar(50) | NN; JPEG, PNG, WebP |
| size_bytes | bigint | NN; > 0 dan <= 5242880 (batas awal 5 MiB) |
| width, height | integer | NN; masing-masing > 0 |

URL publik dibentuk dari konfigurasi CDN + storage key, bukan wajib disimpan sebagai URL permanen. Alt text berada pada resource yang memakai gambar karena konteksnya bisa berbeda. File tidak disimpan sebagai base64 di tabel konten. Penghapusan upload yang masih direferensikan, termasuk oleh konten soft deleted yang dipertahankan, ditolak. Cleanup upload yatim harus memeriksa referensi dan memakai koordinasi transaksi agar tidak berlomba dengan pemasangan gambar baru.

### 5.2 `banners`

Tambahkan kolom bersama konten.

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| title | varchar(150) | NN |
| subtitle | varchar(500) | Opsional |
| image_id | uuid | NN FK uploads |
| image_alt | varchar(200) | NN |
| button_label | varchar(100) | Opsional |
| button_url | text | Opsional; path internal/HTTPS yang diizinkan |
| sort_order | integer | NN DEFAULT 0; >= 0 |
| is_active | boolean | NN DEFAULT false |

CHECK pasangan tombol: keduanya NULL atau keduanya terisi. Ubah string kosong menjadi NULL sebelum validasi. Publik mengambil `is_active=true AND deleted_at IS NULL`, urut `sort_order, id`. Banyak banner boleh aktif.

### 5.3 `faqs`

Tambahkan kolom bersama konten.

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| question | varchar(300) | NN |
| answer | varchar(5000) | NN, teks biasa |
| sort_order | integer | NN DEFAULT 0; >= 0 |
| is_active | boolean | NN DEFAULT false |

### 5.4 `stories`

Tambahkan kolom bersama konten.

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| title | varchar(200) | NN |
| image_id | uuid | NN FK uploads |
| image_alt | varchar(200) | NN |
| is_active | boolean | NN DEFAULT false |

Partial unique index pada nilai `is_active` ketika aktif dan belum dihapus menjamin paling banyak satu kisah aktif. Penggantian kisah aktif menonaktifkan kisah lama kemudian mengaktifkan kisah baru dalam satu transaksi. Aplikasi menangani konflik unique bila dua admin melakukannya bersamaan.

### 5.5 `story_paragraphs`

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| story_id | uuid | NN FK stories |
| position | smallint | NN; 1–30 |
| content | varchar(5000) | NN, teks biasa, tidak kosong |
| updated_at | timestamptz | NN |

UQ `(story_id, position)`. Satu kisah wajib memiliki 1–30 paragraf, divalidasi di transaksi backend. Update array paragraf mengganti seluruh daftar dalam transaksi bersama update kisah dan audit. Tidak perlu soft delete per paragraf; versi lama untuk audit disimpan sebagai perubahan konten yang telah disanitasi.

### 5.6 `menus`

Tambahkan kolom bersama konten.

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| name | varchar(150) | NN |
| description | varchar(2000) | Opsional |
| category | varchar(10) | NN; `makanan`, `minuman` |
| price | bigint | NN; > 0 |
| image_id | uuid | NN FK uploads |
| image_alt | varchar(200) | NN |
| is_available | boolean | NN DEFAULT true |
| is_active | boolean | NN DEFAULT false |
| sort_order | integer | NN DEFAULT 0; >= 0 |

Mapping data frontend: `nama → name`, `harga → price` (contoh `Rp 16.000` menjadi `16000`), `tipe → category`, `image → image_id` setelah impor aset. Menu habis boleh ditampilkan tetapi tidak dipesan. Kategori cukup enum karena belum ada CRUD kategori. Tidak ada kolom stok pada MVP.

### 5.7 `testimonials` — testimoni manual admin

Tambahkan kolom bersama konten.

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| display_name | varchar(150) | NN; nama narasumber sesuai input admin |
| origin | varchar(200) | Opsional; misalnya `Warga Sleman` |
| score | numeric(2,1) | NN; CHECK 1 <= score AND score <= 5 |
| comment | varchar(2000) | NN |
| sort_order | integer | NN DEFAULT 0; >= 0 |
| is_active | boolean | NN DEFAULT false |

Nilai `4.6` pada mock frontend valid di sini. Tidak memiliki akun client fiktif, `order_id`, atau label pembelian terverifikasi. Respons publik menambahkan penanda `source: manual_testimonial`. Testimoni tidak dihitung pada `/ratings/summary`. Jika slider homepage juga menampilkan ulasan transaksi, gabungkan pada lapisan API dengan penanda sumber; jangan menggabungkan penyimpanannya.

## 6. Pesanan dan pembayaran

### 6.1 `orders`

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| order_number | varchar(50) | NN UQ; dibuat backend, misalnya `ORD-20261126-0001` |
| customer_id | uuid | NN FK users; pemilik wajib role client |
| customer_name | varchar(150) | NN; snapshot nama saat checkout |
| customer_phone | varchar(16) | NN; normalisasi 8–15 digit, `+` opsional |
| notes | varchar(1000) | Opsional |
| order_status | varchar(25) | NN DEFAULT `awaiting_payment`; enum di bagian 8 |
| payment_status | varchar(25) | NN DEFAULT `unpaid`; enum di bagian 8 |
| subtotal | bigint | NN; > 0 |
| tax_amount, service_fee | bigint | NN DEFAULT 0; masing-masing >= 0 |
| total | bigint | NN; > 0; CHECK total = subtotal + tax_amount + service_fee |
| currency | char(3) | NN DEFAULT `IDR`; CHECK = `IDR` |
| payment_expires_at | timestamptz | NN; awalnya 30 menit dari create |
| cancellation_pending | boolean | NN DEFAULT false |
| cancellation_requested_at | timestamptz | Opsional |
| requires_review | boolean | NN DEFAULT false |
| review_reason | text | Opsional; wajib ketika requires_review=true |
| fulfillment_payment_id | uuid | Opsional FK payment_attempts, lihat constraint di bawah |
| paid_at | timestamptz | Opsional; pertama kali pembayaran pemenuhan tervalidasi |
| preparing_at, ready_at | timestamptz | Opsional |
| completed_at | timestamptz | Opsional |
| completed_by | uuid | Opsional FK users; wajib admin saat completed |
| cancelled_at, expired_at | timestamptz | Opsional |
| updated_at | timestamptz | NN |

Order tidak memiliki endpoint delete dan tidak di-soft-delete pada MVP. `customer_id` tetap mengikuti nama kontrak API tetapi mengacu ke `users.role=client`. Tidak menyimpan kode pickup plaintext pada order.

`fulfillment_payment_id` memilih satu pembayaran untuk memenuhi order; pembayaran ganda tetap tercatat pada attempt lain dan masuk review. Tambahkan FK komposit `(fulfillment_payment_id, id) → payment_attempts(id, order_id)` setelah kedua tabel dibuat, sehingga pembayaran pilihan pasti milik order yang sama. Gunakan UQ `(id, order_id)` pada payment attempts sebagai target FK. Pointer boleh NULL sebelum dibayar. CHECK completed mewajibkan `completed_at`, `completed_by`, dan `paid_at` terisi, tetapi **tidak** memaksa `payment_status=paid` selamanya karena refund/dispute dapat datang setelah completed.

Nomor order jangan dibuat dengan `COUNT(*) + 1`. Gunakan sequence global atau counter harian terkunci dengan tanggal bisnis Asia/Jakarta; UQ tetap menjadi perlindungan terakhir.

### 6.2 `order_items`

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| order_id | uuid | NN FK orders |
| menu_id | uuid | NN FK menus; menu hanya soft delete |
| menu_name | varchar(150) | NN; snapshot |
| unit_price | bigint | NN; > 0; snapshot |
| quantity | smallint | NN; 1–99 |
| line_total | bigint | NN; CHECK = unit_price * quantity |
| notes | varchar(300) | Opsional |

UQ `(order_id, menu_id)`. Satu order berisi 1–50 baris dan subtotal harus sama dengan jumlah `line_total`; backend memvalidasi dalam transaksi, bukan CHECK lintas baris. Snapshot item/total immutable setelah create. Perubahan nama/harga/status menu tidak menulis ulang histori.

### 6.3 `payment_attempts`

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| order_id | uuid | NN FK orders |
| provider | varchar(20) | NN DEFAULT `midtrans`; CHECK = `midtrans` |
| environment | varchar(10) | NN; `sandbox`, `production` |
| provider_order_id | varchar(100) | NN; ID eksternal dibuat sebelum panggilan Snap |
| provider_transaction_id | varchar(150) | Opsional sampai tersedia |
| initialization_status | varchar(15) | NN DEFAULT `initializing`; `initializing`, `unknown`, `ready`, `failed` |
| payment_status | varchar(25) | NN DEFAULT `unpaid`; enum pembayaran |
| is_active | boolean | NN DEFAULT true; meliputi initializing/unknown yang belum pasti |
| snap_token_encrypted | text | Opsional; terisi bila sesi berhasil dibuat |
| redirect_url | text | Opsional |
| provider_status | varchar(50) | Opsional; status mentah provider |
| fraud_status | varchar(30) | Opsional |
| payment_type | varchar(50) | Opsional; misalnya qris |
| amount | bigint | NN; > 0, sama dengan total snapshot order |
| currency | char(3) | NN DEFAULT `IDR`; CHECK = `IDR` |
| expires_at | timestamptz | NN; selaras masa pembayaran order |
| paid_at | timestamptz | Opsional; waktu dana tervalidasi, tidak dihapus saat refund |
| last_synced_at | timestamptz | Opsional |
| retry_count | integer | NN DEFAULT 0; >= 0 |
| next_retry_at | timestamptz | Opsional; untuk worker rekonsiliasi |
| last_error_code | varchar(100) | Opsional; tanpa secret/payload sensitif |
| updated_at | timestamptz | NN |

UQ `(provider, environment, provider_order_id)`; UQ `(provider, environment, provider_transaction_id)` bila transaction ID tidak NULL. Gunakan prefix lingkungan pada provider order ID dan isolasi konfigurasi/secret sandbox-production. Partial UQ `(order_id) WHERE is_active=true` mencegah dua attempt aktif. Reservasi baris attempt dan commit sebelum memanggil provider; request paralel mengembalikan attempt yang sudah ada.

`is_active` adalah attempt yang sedang berlangsung, bukan tanda pembayaran pilihan. Saat paid/gagal/expired/cancelled terkonfirmasi, attempt menjadi tidak aktif. Setelah attempt terminal, MVP menolak pembuatan attempt baru untuk order itu sesuai `listapi.md`; client membuat order baru. Histori banyak attempt tetap didukung untuk rekonsiliasi/pengembangan. `unknown` akibat timeout tetap aktif dan direkonsiliasi menggunakan provider_order_id yang sama. Hasil Get Status tidak ditemukan saja tidak menjadikan attempt failed.

### 6.4 `payment_adjustments`

Menyimpan kejadian perubahan dana dari provider agar dashboard refund berdasarkan waktu refund tetap akurat.

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| payment_attempt_id | uuid | NN FK payment_attempts |
| kind | varchar(25) | NN; `refund`, `chargeback` |
| provider_reference | varchar(150) | Opsional; referensi refund/dispute bila tersedia |
| event_key | varchar(200) | NN; identitas perubahan dana stabil dari provider/rekonsiliasi |
| amount | bigint | NN; > 0; nominal delta kejadian, bukan total kumulatif |
| occurred_at | timestamptz | NN; waktu kejadian provider |
| source_webhook_id | uuid | Opsional FK payment_webhook_events |

UQ `(payment_attempt_id, event_key)`. Webhook berulang tidak menambah refund dua kali. Bila provider hanya memberi total refund kumulatif, hitung delta terhadap total terverifikasi di bawah lock attempt; jangan insert ulang nilai kumulatif. Validasi jumlah refund <= amount pembayaran. Chargeback dicatat terpisah dari refund; jangan menjumlahkannya otomatis ke refunded_amount. Ini pencatatan rekonsiliasi, bukan endpoint untuk memulai refund.

### 6.5 `pickup_verifications`

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| order_id | uuid | NN FK orders, UQ; satu kode per order |
| code_ciphertext | text | NN; ciphertext dengan nonce/tag sesuai algoritme enkripsi |
| code_hmac | text | NN; HMAC yang mengikat order_id dan kode |
| encryption_key_version | varchar(50) | NN; referensi versi kunci, bukan nilai kunci |
| hmac_key_version | varchar(50) | NN |
| failed_attempts | integer | NN DEFAULT 0; >= 0 |
| attempt_window_started_at | timestamptz | Opsional; awal window kesalahan 15 menit |
| locked_until | timestamptz | Opsional |
| used_at | timestamptz | Opsional |
| verified_by | uuid | Opsional FK users; admin |
| updated_at | timestamptz | NN |

Kode plaintext tepat empat digit string, termasuk nol awal (`0372`), dibuat dengan CSPRNG. Tidak ada unique global pada kode. Kunci enkripsi/HMAC berada di secret manager di luar database. CHECK `(used_at IS NULL) = (verified_by IS NULL)`; pemakaian hanya sekali. Hanya endpoint pemilik boleh mendekripsi kode; serializer admin, log, audit, dan ekspor tidak menyertakannya.

Kesalahan lima kali dalam window 15 menit mengunci 15 menit. Reset penghitung ketika window lewat tanpa lock atau lock telah selesai; simpan kenaikan kesalahan walaupun respons verifikasi gagal (jangan ikut rollback). Rate limit per admin/IP dapat disimpan pada cache bersama, tidak harus tabel tambahan.

### 6.6 `ratings` — ulasan pesanan client

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| order_id | uuid | NN FK orders, UQ termasuk baris soft deleted |
| client_id | uuid | NN FK users; harus sama dengan orders.customer_id |
| score | smallint | NN; 1–5, integer |
| comment | varchar(2000) | Opsional |
| status | varchar(15) | NN DEFAULT `pending`; `pending`, `published`, `hidden` |
| moderation_reason | text | Opsional; wajib ketika hidden |
| moderated_by | uuid | Opsional FK users; admin |
| moderated_at | timestamptz | Opsional |
| updated_at | timestamptz | NN |
| deleted_at | timestamptz | Opsional |
| deleted_by | uuid | Opsional FK users; pemilik atau admin |
| deletion_reason | text | Opsional; wajib bila dihapus admin |

Create memerlukan order completed milik client; lakukan pemeriksaan dengan transaksi. Untuk menjamin kepemilikan pada database, tambahkan UQ `orders(id, customer_id)` dan FK komposit `ratings(order_id, client_id) → orders(id, customer_id)`. Pengubahan skor/komentar oleh pemilik mengembalikan pending dan membersihkan metadata moderasi lama; historinya tetap di audit. Admin hanya memoderasi, tidak mengganti isi ulasan atau membuat ulasan transaksi. UQ order_id tidak memakai filter deleted_at agar penghapusan tidak membuka ulasan kedua. Respons publik memakai nama pengguna; keterangan `origin` tidak wajib untuk ulasan transaksi karena profil client belum mengumpulkannya.

## 7. Keandalan dan audit

### 7.1 `payment_webhook_events`

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| provider, environment | varchar(20), varchar(10) | NN; midtrans dan sandbox/production |
| fingerprint | char(64) | NN; digest representasi kanonis event relevan |
| provider_order_id | varchar(100) | NN |
| provider_transaction_id | varchar(150) | Opsional |
| payment_attempt_id | uuid | Opsional FK payment_attempts; NULL jika belum dikenal |
| provider_status | varchar(50) | NN |
| provider_occurred_at | timestamptz | Opsional |
| gross_amount_raw | varchar(50) | NN; representasi string untuk verifikasi signature |
| payload_redacted | jsonb | NN; allowlist data yang diperlukan, tanpa signature/secret |
| signature_verified | boolean | NN DEFAULT true; inbox hanya event yang sudah valid |
| processing_status | varchar(15) | NN DEFAULT `received`; received/processing/processed/retry/ignored/dead_letter |
| received_at | timestamptz | NN DEFAULT now() |
| processed_at | timestamptz | Opsional |
| retry_count | integer | NN DEFAULT 0; >= 0 |
| next_retry_at, locked_until | timestamptz | Opsional; backoff dan lease worker |
| last_error_code | varchar(100) | Opsional |
| updated_at | timestamptz | NN |

UQ `(provider, environment, fingerprint)`. Fingerprint menyertakan identitas transaksi, status, fraud, nominal, referensi adjustment, dan waktu provider yang tersedia; jangan hanya memakai order_id atau transaction_id karena satu transaksi memiliki banyak kejadian. Signature diverifikasi terhadap request asli sebelum redaksi. Simpan durable sebelum membalas sukses. Event order tidak dikenal tetap disimpan untuk review; tidak menciptakan order baru. Deduplikasi inbox bukan pengganti idempotensi penerapan perubahan dana/status. Lease kedaluwarsa memungkinkan recovery worker yang crash.

### 7.2 `idempotency_keys`

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| user_id | uuid | NN FK users |
| scope | varchar(200) | NN; method + endpoint/resource kanonis |
| key | varchar(200) | NN; header Idempotency-Key |
| request_hash | char(64) | NN; hash payload kanonis |
| status | varchar(15) | NN; processing/completed/retryable |
| order_id | uuid | Opsional FK orders; resource hasil |
| payment_attempt_id | uuid | Opsional FK payment_attempts |
| response_status | smallint | Opsional; HTTP status hasil |
| response_body_redacted | jsonb | Opsional; tanpa kode pickup/token mentah |
| expires_at | timestamptz | NN; setidaknya 24 jam retensi |
| locked_until | timestamptz | Opsional; lease pemrosesan |
| updated_at | timestamptz | NN |

UQ `(user_id, scope, key)`. Scope membedakan create order dan payment untuk tiap order. Key sama + payload berbeda → konflik; key sama + payload sama → resource yang sama. Bangun ulang respons sensitif dari resource setelah pemeriksaan pemilik, bukan menyimpan Snap token plaintext pada cache respons. Simpan hasil create order secara atomik dengan pemetaan key; recovery request harus menemukan resource lama. Key berbeda tetap ditahan oleh lock order dan unique attempt aktif.

### 7.3 `order_status_histories`

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| order_id | uuid | NN FK orders |
| payment_attempt_id | uuid | Opsional FK payment_attempts |
| status_type | varchar(15) | NN; order/payment/review/cancellation |
| from_value | varchar(30) | Opsional saat create |
| to_value | varchar(30) | NN |
| actor_user_id | uuid | Opsional FK users |
| source | varchar(20) | NN; client/admin/webhook/worker |
| reason | text | Opsional |
| request_id | varchar(100) | NN; correlation ID backend/job |

Append-only. Sumber webhook/worker memiliki actor_user_id NULL, bukan akun atau role baru. Sumber client/admin memiliki aktor pengguna dengan role sesuai. Riwayat status dibuat dalam transaksi yang sama dengan perubahan state. Validasi pasangan status_type dan nilai status di backend/trigger.

### 7.4 `audit_logs`

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| actor_user_id | uuid | Opsional FK users |
| source | varchar(20) | NN; client/admin/webhook/worker |
| action | varchar(100) | NN; misalnya menu.update, rating.hide, order.complete |
| entity_type | varchar(50) | NN; resource yang berubah |
| entity_id | uuid | Opsional; referensi logis lintas jenis resource, bukan FK polymorphic |
| order_id | uuid | Opsional FK orders |
| request_id | varchar(100) | NN |
| reason | text | Opsional |
| changes_redacted | jsonb | Opsional; before/after field yang diizinkan |

Append-only; tidak memiliki updated_at/deleted_at. Catat CRUD konten, moderasi, sinkronisasi admin, kegagalan kode, dan serah terima. Jangan menyimpan kode input, ciphertext/HMAC pickup, Snap token, password/hash password, cookie, ServerKey, atau signature webhook di audit. Perubahan nominal/status dana tidak berasal dari form edit admin.

## 8. Alur transaksi dan batas atomik

Status `order_status`: `awaiting_payment`, `paid`, `preparing`, `ready`, `completed`, `cancelled`, `expired`.

Status `payment_status` pada order/attempt: `unpaid`, `pending`, `paid`, `failed`, `expired`, `cancelled`, `partially_refunded`, `refunded`, `disputed`.

| Tahap | Operasi database dan aturan |
| --- | --- |
| Quote | Baca menu aktif/tersedia, hitung dengan harga server; tidak insert order |
| Create order | Reservasi idempotency key; baca/kunci menu secara konsisten dengan edit admin; insert order, 1–50 snapshot item, histori dan hasil key dalam satu transaksi |
| Buka Snap | Kunci order, validasi belum terminal dan menu masih tersedia; reservasi attempt aktif dengan provider_order_id; commit lalu panggil Midtrans; simpan hasil pada attempt yang sama |
| Snap timeout | initialization_status=unknown, attempt tetap aktif; worker rekonsiliasi ID yang sama; respons 202 |
| Webhook/sync | Validasi provider sesuai listapi.md, simpan inbox; Get Status dilakukan di luar transaksi panjang; penerapan hasil memakai lock order/attempt dan pemeriksaan state terbaru |
| Pembayaran normal valid | Dalam satu transaksi: attempt paid + paid_at, order paid + pointer pembayaran + paid_at, insert satu pickup_verifications, histori dan audit |
| Pembayaran setelah cancelled/expired | Catat dana pada attempt dan order; order terminal dipertahankan, requires_review=true; tidak terbitkan kode otomatis |
| Pembayaran ganda | Semua penerimaan dana tetap tercatat; satu fulfillment_payment_id, requires_review=true; tidak ada pemenuhan/kode kedua |
| Penyiapan | Admin hanya paid → preparing → ready; syarat pembayaran paid dan tidak review; timestamp dan histori disimpan atomik |
| Kode salah | Lock order lalu pickup; tambah penghitung/window/lock dan audit tanpa kode; commit meskipun API mengembalikan error |
| Serah terima | Lock order lalu pickup; wajib ready, payment_status=paid, bukan review, kode cocok/belum dipakai/tidak terkunci; isi completed_at/by, used_at/verified_by dan satu audit dalam transaksi |
| Complete diulang | Jika sudah completed, kembalikan hasil sebelumnya tanpa membuat serah terima/audit completion kedua |
| Cancel/expiry | Periksa dan koordinasikan provider; status belum pasti memakai cancellation_pending/retry; tidak menganggap jam expiry sebagai bukti dana belum masuk |
| Refund/dispute | Insert adjustment terdeduplikasi dan update payment status/histori; order completed tetap completed; pengambilan yang belum selesai diblokir |
| Ulasan | Setelah completed saja; insert satu ratings per order; published saja masuk agregat publik |

Gunakan urutan lock konsisten (order → attempt/pickup) untuk mengurangi deadlock. Jangan menahan transaksi database selama menunggu jaringan Midtrans. Worker memilih pekerjaan dengan row lock/lease, melakukan retry dengan backoff, dan memindahkan kegagalan permanen ke dead_letter/requires_review. Perubahan eksternal yang berlomba harus direkonsiliasi; event lama tidak boleh menurunkan paid menjadi pending/expired. Semua jalur webhook, sync manual, dan worker memakai service transisi yang sama.

Kode ditampilkan hanya ketika order paid/preparing/ready, pembayaran paid, belum used, dan tidak review. Respons endpoint kode menggunakan Cache-Control: no-store. Partially refunded juga tidak memenuhi syarat payment_status=paid untuk serah terima. Tidak ada bypass completed/reset kode pada MVP. Resolusi review tetap memerlukan prosedur terkontrol dan diaudit; endpointnya belum ditentukan di listapi.md.

## 9. Constraint, indeks, dan penghapusan

Contoh constraint PostgreSQL utama (potongan DDL setelah tabel/kolom dibuat, bukan migration lengkap):

```sql
CREATE UNIQUE INDEX users_email_uq ON users (lower(email));
CREATE UNIQUE INDEX stories_one_active_uq ON stories (is_active)
  WHERE is_active = true AND deleted_at IS NULL;
CREATE UNIQUE INDEX payment_one_active_uq ON payment_attempts (order_id)
  WHERE is_active = true;
CREATE UNIQUE INDEX provider_transaction_uq
  ON payment_attempts (provider, environment, provider_transaction_id)
  WHERE provider_transaction_id IS NOT NULL;
ALTER TABLE order_items ADD CONSTRAINT order_item_menu_uq
  UNIQUE (order_id, menu_id);
ALTER TABLE ratings ADD CONSTRAINT rating_order_uq UNIQUE (order_id);
ALTER TABLE pickup_verifications ADD CONSTRAINT pickup_order_uq UNIQUE (order_id);
ALTER TABLE orders ADD CONSTRAINT order_owner_uq UNIQUE (id, customer_id);
ALTER TABLE ratings ADD CONSTRAINT rating_owner_fk
  FOREIGN KEY (order_id, client_id) REFERENCES orders (id, customer_id);
ALTER TABLE payment_attempts ADD CONSTRAINT payment_order_pair_uq
  UNIQUE (id, order_id);
ALTER TABLE orders ADD CONSTRAINT fulfillment_payment_owner_fk
  FOREIGN KEY (fulfillment_payment_id, id)
  REFERENCES payment_attempts (id, order_id);
```

| Tabel | Indeks tambahan untuk pola baca/worker |
| --- | --- |
| banners, faqs, testimonials | `(sort_order, id)` WHERE is_active=true AND deleted_at IS NULL |
| menus | `(category, is_available, sort_order, id)` WHERE is_active=true AND deleted_at IS NULL |
| orders | `(customer_id, created_at DESC)`, `(order_status, created_at DESC)`, `(payment_status, created_at DESC)` |
| orders | `(payment_expires_at)` WHERE order_status='awaiting_payment'; `(created_at)` WHERE requires_review=true; `(completed_at)` |
| payment_attempts | `(order_id, created_at DESC)`, `(paid_at)`, `(next_retry_at)` untuk rekonsiliasi |
| payment_adjustments | `(kind, occurred_at)`, `(payment_attempt_id)` |
| ratings | `(created_at DESC)` WHERE status='published' AND deleted_at IS NULL; `(client_id, created_at DESC)` |
| payment_webhook_events | `(processing_status, next_retry_at)`, `(provider, environment, provider_order_id)` |
| idempotency_keys | `(expires_at)` |
| order_status_histories | `(order_id, created_at, id)` |
| audit_logs | `(entity_type, entity_id, created_at)`, `(order_id, created_at)`, `(actor_user_id, created_at)` |

Indeks semua FK yang sering dipakai join/pemeriksaan delete, termasuk image_id dan aktor bila diperlukan. Pencarian q dapat dimulai dengan ILIKE terparameterisasi; tambahkan indeks pencarian setelah kebutuhan terukur. Indeks bukan pengganti filter hak akses.

Konten dihapus secara soft delete. Menu yang pernah dipesan tetap menjadi target FK order item. Jangan cascade delete users, order, payment, adjustment, pickup, rating, webhook, dan audit. Penggantian paragraf boleh hard delete baris anak dalam transaksi; bila kisah benar-benar dipurge melalui maintenance, cascade hanya boleh pada paragrafnya. Session expired dan idempotency key yang lewat retensi boleh dibersihkan berkala. Kebijakan retensi PII, webhook, dan audit ditetapkan sebelum production; redaksi/anonimisasi akun tidak boleh merusak snapshot atau jejak dana.

## 10. Relasi utama

```mermaid
erDiagram
    USERS ||--o{ AUTH_SESSIONS : memiliki
    USERS ||--o{ ORDERS : memesan
    USERS ||--o{ UPLOADS : mengunggah
    UPLOADS ||--o{ BANNERS : gambar
    UPLOADS ||--o{ STORIES : gambar
    UPLOADS ||--o{ MENUS : gambar
    STORIES ||--|{ STORY_PARAGRAPHS : berisi
    USERS ||--o{ TESTIMONIALS : mengelola
    ORDERS ||--|{ ORDER_ITEMS : berisi
    MENUS ||--o{ ORDER_ITEMS : referensi_snapshot
    ORDERS ||--o{ PAYMENT_ATTEMPTS : percobaan
    PAYMENT_ATTEMPTS ||--o{ PAYMENT_ADJUSTMENTS : perubahan_dana
    PAYMENT_ATTEMPTS o|--o{ PAYMENT_WEBHOOK_EVENTS : notifikasi
    ORDERS ||--o| PICKUP_VERIFICATIONS : kode
    ORDERS ||--o| RATINGS : ulasan
    USERS ||--o{ RATINGS : menulis
    ORDERS ||--o{ ORDER_STATUS_HISTORIES : histori
    USERS ||--o{ IDEMPOTENCY_KEYS : request
    ORDERS o|--o{ AUDIT_LOGS : jejak
```

Relasi pembuat/pengubah konten dan aktor audit tetap mengikuti FK di kamus tabel meskipun sebagian tidak digambar agar diagram terbaca. `fulfillment_payment_id` adalah relasi opsional order ke tepat satu attempt miliknya.

## 11. Ekstensi frontend dan penyesuaian kontrak

### 11.1 Testimoni manual

`listapi.md` bagian rating mengizinkan resource terpisah untuk testimoni manual; halaman `/rating` saat ini memang memerlukannya. Usulan endpoint tambahan: publik `GET /testimonials`; admin `GET/POST /admin/testimonials` dan `GET/PATCH/DELETE /admin/testimonials/{id}`. Field mengikuti tabel testimonials. Endpoint ini **belum tercantum sebagai kontrak utama listapi.md**. Moderasi ulasan transaksi tetap memakai `/admin/ratings`; frontend perlu membedakan kedua jenis konten.

### 11.2 Form kontak — tabel ekstensi `contact_messages`

Frontend `/hubungin-kami` memiliki nama, keperluan, dan pesan tetapi belum ada submit handler maupun endpoint pada listapi.md. Bila pesan disimpan pada backend, gunakan tabel berikut (bukan order dan tidak menciptakan role baru):

| Kolom tambahan | Tipe | Aturan |
| --- | --- | --- |
| client_id | uuid | Opsional FK users bila pengirim login |
| name | varchar(150) | NN |
| subject | varchar(300) | NN; input keperluan |
| message | varchar(5000) | NN |
| status | varchar(15) | NN DEFAULT `new`; new/read/resolved |
| handled_by | uuid | Opsional FK users; admin |
| handled_at | timestamptz | Opsional |
| updated_at | timestamptz | NN |
| deleted_at | timestamptz | Opsional |

Indeks `(status, created_at DESC)`. Usulan endpoint tambahan `POST /contact-messages` dengan rate limit dan admin read/update status. Form saat ini tidak mengumpulkan email/telepon sehingga pesan tamu tidak memiliki kanal balasan; jangan menyimpulkan informasi kontak dari field nama. Jika tombol akhirnya membuka WhatsApp tanpa penyimpanan, tabel ini tidak diperlukan. Pesanan partai besar pada form tetap inquiry sampai secara eksplisit dibuat sebagai order.

### 11.3 Konten statis

Alamat restoran, logo, gambar lokasi, dekorasi, dan CTA menu masih hardcoded. Tetap menjadi aset/config frontend selama belum ada kebutuhan admin mengubahnya; `site_settings` belum diperlukan. Jika ditambahkan CMS untuk bagian ini, definisikan endpoint dan field spesifik terlebih dahulu.

## 12. Query dashboard dan hak akses

Dashboard berasal dari query, bukan angka yang bebas diedit admin:

| Nilai | Sumber dan semantik |
| --- | --- |
| total_orders | COUNT orders berdasarkan created_at pada rentang |
| paid_amount | SUM payment_attempts.amount berdasarkan paid_at; setiap penerimaan tervalidasi dihitung sekali termasuk pembayaran ganda untuk rekonsiliasi |
| refunded_amount | SUM payment_adjustments.amount kind=refund berdasarkan occurred_at; tidak dikurangkan lagi dari paid_amount |
| completed_orders | COUNT orders berdasarkan completed_at |
| active_menus | COUNT menus aktif dan belum soft deleted saat ini |
| rating_average | AVG ratings.score, published dan belum dihapus, berdasarkan created_at pada rentang |

Tanggal input inklusif Asia/Jakarta diterjemahkan menjadi interval UTC `[awal_hari, awal_hari_setelah_tanggal_akhir)`. Filter environment pembayaran agar sandbox tidak masuk ringkasan production. Jika produk memilih pendapatan hanya dari pembayaran pemenuhan, tambahkan metrik berbeda melalui fulfillment_payment_id; jangan menyembunyikan dana duplikat dari ringkasan penerimaan. Agregasi bukan laporan settlement/akuntansi Midtrans.

| Aktor | Hak akses |
| --- | --- |
| Publik tanpa login | Baca konten aktif dan ulasan published saja |
| client | Data akun/session sendiri, order/payment/kode/ulasan sendiri; buat order, cancel sebelum lunas, sync terbatas |
| admin | CRUD konten/testimoni, moderasi rating, lihat pesanan tanpa kode, preparing/ready, konfirmasi kode, sync dan dashboard |
| Backend webhook/worker | Identitas sistem, bukan user role; verifikasi provider, rekonsiliasi, expiry dan audit |

Backend mengambil user_id dari session, tidak mempercayai customer_id/role/harga/status dari body. Role admin tidak diberi akses langsung untuk menetapkan paid, mengubah nominal, atau completed di luar prosedur verifikasi. Filter kepemilikan dijalankan sebelum merespons detail pembayaran maupun kode.

## 13. Urutan implementasi dan pemeriksaan

Urutan migration yang menghindari ketergantungan melingkar:

1. users, auth_sessions, uploads.
2. banners, faqs, stories, story_paragraphs, menus, testimonials.
3. orders tanpa FK fulfillment_payment_id; order_items dan payment_attempts.
4. Tambahkan FK komposit fulfillment_payment_id; buat pickup_verifications dan ratings.
5. payment_webhook_events, lalu payment_adjustments; order_status_histories, audit_logs, idempotency_keys.
6. contact_messages bila penyimpanan kontak dipilih; indeks dan CHECK lainnya.

Pemeriksaan penerimaan database/backend: hanya client/admin valid; email tidak ganda akibat kapitalisasi; satu kisah aktif saat update paralel; snapshot tetap setelah menu dihapus; satu order per idempotency key; satu attempt aktif meski key berbeda; timeout tidak membuat tagihan kedua; webhook berulang tidak membuat dana/kode ganda; paid tidak turun akibat event lama; late payment masuk review; kode nol awal valid; percobaan salah tersimpan dan terkunci; complete paralel hanya satu serah terima; refund/dispute memblokir pickup tanpa menghapus completed; satu ulasan per order termasuk setelah soft delete; testimoni manual tidak memengaruhi agregat ulasan client.
