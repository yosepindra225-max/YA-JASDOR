# YA JASDOR

Website pemesanan kopi ke WhatsApp admin. Nomor admin diatur melalui environment variable hosting, sehingga tidak disimpan dalam repositori publik. Pemilihan outlet, menu, status tersedia/habis, dan pilihan varian Kopi Kenangan menggunakan konektor read-only ke proyek komunitas [Cliffamr/kopi-kenangan-outlets](https://github.com/Cliffamr/kopi-kenangan-outlets). Tidak berafiliasi dengan Kopi Kenangan.

## Menjalankan

Memerlukan Node.js 22 atau lebih baru. Tidak memerlukan instalasi dependency.

```powershell
npm start
```

Buka http://127.0.0.1:4173. File HTML tidak dapat berdiri sendiri untuk integrasi data; backend harus berjalan.

```powershell
npm run build
npm test
```

Build menghasilkan Worker ESM `dist/server/index.js` dengan semua aset tertanam. Manifest Sites mempertahankan project ID yang sudah ada dan tidak memakai mode static karena `/api/kk/*` memerlukan server.

## Deploy ke Vercel

Proyek sudah menyertakan `vercel.json` dan Vercel Function `api/kk.mjs`. Upload seluruh isi proyek ke repositori GitHub khusus YA JASDOR, lalu import repositori tersebut sebagai proyek baru di Vercel. Jangan upload ke repositori portofolio yang berbeda.

Pengaturan:

| Pengaturan | Nilai |
| --- | --- |
| Framework Preset | Other |
| Root Directory | Direktori yang memuat `package.json` dan `vercel.json` |
| Build Command | `node scripts/build.mjs` (sudah diatur otomatis) |
| Output Directory | `public` (sudah diatur otomatis) |
| Install Command | Kosong; tidak memerlukan dependency |
| Environment Variable | `WA_ADMIN_PHONE` wajib untuk WhatsApp; `KK_PROVIDER_BASE` opsional |

Di Vercel → Settings → Environment Variables, isi `WA_ADMIN_PHONE` dengan nomor WhatsApp admin memakai format internasional (awalan `62`, tanpa `+` atau spasi), lalu deploy/redeploy. Nomor ini akan terlihat oleh pengunjung web agar mereka bisa menghubungi admin. Tanpa pengaturan ini, tautan WhatsApp tidak diaktifkan. Jangan masukkan token atau password ke variabel nomor admin.

Vercel Function memproses `/api/kk/outlets`, `/api/kk/status`, `/api/kk/menu`, dan `/api/kk/options`. Tidak perlu menambahkan API key atau token akun Kopi Kenangan. Sesudah deploy, uji pencarian outlet, pemilihan menu/varian, dan pembuatan pesan WhatsApp. Tautan deployment yang berhasil diperlukan untuk memverifikasi data langsung. Konfigurasi ini belum diuji pada deployment Vercel sungguhan dalam sesi ini.

## Sumber data

Mode penyedia eksternal hanya digunakan jika `KK_PROVIDER_BASE` diisi. Referensi penyedia komunitas adalah `https://kopi-kenangan-outlets.vercel.app`, yang sedang paused saat pemeriksaan deployment. Ini server publik milik pengembang komunitas, bukan akses partner resmi dan tidak ada jaminan layanan. Untuk operasional, deploy salinan penyedia yang Anda kelola sesuai izin/lisensi yang berlaku, lalu atur `KK_PROVIDER_BASE` pada runtime hosting YA JASDOR. Variabel itu menerima origin HTTPS, bukan URL dari pengunjung. Konektor tidak memerlukan API key, tidak memakai token contoh dari GitHub, dan tidak mengirim nama/nomor pelanggan ke penyedia.

Endpoint lokal:

- `/api/kk/outlets?q=...`: pencarian outlet; hasil daftar bersumber data tersimpan.
- `/api/kk/status?store=...`: status outlet beserta penanda sumber `cached`, `kk_api`, `verified`, dan sebagainya.
- `/api/kk/menu?store=...`: menu, harga, gambar, dan boolean `available`.
- `/api/kk/options?store=...&product=...`: varian dan tambahan yang kompatibel.

Nama properti mengikuti implementasi `api/menu.py` dan `api/options.py` yang dibaca dari repositori acuan pada sesi ini. Konektor memeriksa outlet/produk/SKU dan menolak respons yang tidak sesuai. Tidak ada pembuatan order atau pembayaran melalui API ini.

## Batasan data dan checkout

Status tersedia/habis bukan jumlah stok. Sumber tidak menyediakan jumlah stok produk. Menu dapat di-cache sekitar 5 menit dan opsi 10 menit oleh penyedia; cache konektor lokal 15 detik. Tampilan tidak mengklaim data tanpa jeda. Status outlet dari fallback disertai label data tersimpan.

Produk yang ditandai habis tidak dapat dipilih. Bila opsi tidak tersedia atau struktur berubah, produk tidak dapat ditambahkan; hubungi admin. Backend sumber belum mendukung produk tanpa opsi secara konsisten: implementasinya dapat mengembalikan 404 untuk produk semacam itu. Isi paket/combo tetap memerlukan konfirmasi admin.

Keranjang berlaku untuk satu outlet; menu contoh merek lain tidak boleh dicampur dengan menu terhubung. Sebelum membuat tautan WhatsApp, aplikasi membaca kembali status outlet, menu, harga varian, dan kompatibilitas tambahan. Jika harga berubah, pembeli harus meninjau total dan memeriksa lagi. Nama, catatan, dan isi keranjang hanya dimasukkan ke WhatsApp setelah pengguna menekan tautan yang disiapkan. Pengguna tetap harus menekan Kirim di WhatsApp. Ketersediaan dan harga akhir dikonfirmasi admin; tidak ada reservasi stok otomatis.

## Hasil verifikasi sesi

Pengujian lokal memakai fixture kontrak, kegagalan jaringan, status habis, kompatibilitas tambahan, batas outlet, dan isi WhatsApp; ini bukan bukti layanan upstream sedang aktif. Akses jaringan langsung pada komputer eksekusi gagal dengan DNS `ENOTFOUND`, sehingga akses data live dan browser belum diverifikasi. Publikasi sebelumnya juga terblokir DNS ke layanan Git hosting.

## Pembaruan sumber setelah deployment

Server publik komunitas yang sebelumnya dijadikan default ternyata berstatus Deployment Paused saat diuji. Default sekarang memakai direktori outlet publik yang dibundel (1.383 outlet, ketersediaan lama sengaja dihapus), serta pembaca server-side langsung untuk status outlet, menu pickup, dan varian. Referensi struktur data tetap berasal dari repositori komunitas. Direktori perlu diperbarui berkala lewat pembaruan kode; tidak diklaim sebagai daftar outlet real-time.

Biarkan `KK_PROVIDER_BASE` kosong untuk mode ini. `WA_ADMIN_PHONE` tetap diperlukan: backend memakai nomor tersebut untuk membuat sesi guest web ordering saat membaca menu. Token hanya disimpan di memori server dan tidak dikirim ke browser. Tidak ada order atau pembayaran otomatis. Jika pembacaan langsung gagal, aplikasi menampilkan pesan kegagalan; tidak mengganti stok dengan data contoh. Jika status outlet gagal dibaca, status menjadi tidak diketahui, disertai penanda data tersimpan.
