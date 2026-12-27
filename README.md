# KantongKu

Buku kas pribadi untuk Android dan web. Catat pengeluaran dari foto struk, cocokkan dengan mutasi bank, lalu lihat pengaruhnya pada anggaran bulan ini. Pemindaian dan saran kategori berjalan di perangkat tanpa langganan atau kunci API AI.

[**Rilis v2.0**](https://github.com/codebyghiats/KantongKu/releases/tag/v2.0) · [Menjalankan aplikasi](#menjalankan-aplikasi) · [Laporkan masalah](https://github.com/codebyghiats/KantongKu/issues)

[**Unduh APK Android v2.0**](https://github.com/codebyghiats/KantongKu/releases/download/v2.0/KantongKu-v2.0.apk)

**Pengguna v1.0** — Android memasang v2.0 sebagai aplikasi terpisah karena ID paket berubah dari `com.kantongku.app` ke `id.kantongku.app`. Simpan cadangan JSON dari v1 jika tersedia, lalu coba impor ke v2 yang masih kosong. Periksa saldo, tanggal, dan jumlah transaksi sebelum menghapus versi lama. Pemulihan lintas versi APK belum diuji pada HP fisik.

## Pratinjau

| Beranda | Pemindai struk | Anggaran bulanan |
|:--:|:--:|:--:|
| ![Saldo, pemasukan, pengeluaran, dan transaksi terbaru](docs/preview/beranda.png) | ![Pilihan kamera atau galeri di pemindai lokal](docs/preview/pindai.png) | ![Perbandingan pengeluaran dan batas tiap kategori](docs/preview/anggaran.png) |

![Laporan mode gelap dengan tren arus kas enam bulan dan proporsi pengeluaran per kategori](docs/preview/laporan.png)

Tangkapan layar berasal dari aplikasi web pada ukuran ponsel dan desktop. Semua transaksi dalam gambar adalah contoh.

## Fitur v2.0

| Fitur | Cara kerja |
| --- | --- |
| Buku kas | Tambah, ubah, cari, dan filter transaksi berdasarkan bulan, jenis, atau kategori. Saldo menggabungkan saldo awal akun aktif dan arus kas seluruh periode. |
| Pindai struk | Ambil foto atau pilih gambar. Tesseract membaca teks Indonesia dan Inggris. Periksa nama toko, tanggal, bukti total, dan kategori sebelum menyimpan. Total yang meragukan perlu diisi atau dikoreksi. |
| Kategori lokal | Saran mempertimbangkan koreksi nama toko, kemiripan dengan transaksi berlabel, dan kata kunci. Ubah saran saat memeriksa struk untuk mengajari aplikasi. |
| Anggaran | Tentukan batas bulanan per kategori. Beranda menampilkan peringatan ketika pemakaian mencapai 80% atau melebihi batas. |
| Laporan | Bandingkan pemasukan dan pengeluaran per bulan, lihat kategori dengan pengeluaran terbesar, dan periksa transaksi penyusun perbandingan periode. |
| Mutasi CSV | Tinjau debit dan kredit, cocokkan dengan catatan lama, atau lewati baris yang sama. |
| Notifikasi Android **eksperimental** | Pilih BCA mobile atau BRImo dan berikan izin Android. Notifikasi yang dikenali masuk sebagai draf untuk dikonfirmasi. |
| Privasi | Tema terang dan gelap, penyamaran nominal, PIN empat digit, kunci otomatis, cadangan JSON, dan ekspor CSV. |

## Mulai mencatat

1. Di **Beranda**, pilih **Catat transaksi** atau **Pindai struk**.
2. Untuk memasukkan mutasi, buka **Impor mutasi** dan buat akun lokal. Masukkan saldo awal sebelum transaksi pertama yang akan dicatat agar saldo tidak terhitung dua kali.
3. Pilih akun, unggah CSV, lalu periksa pilihan setiap baris. Jika pengeluaran sudah tercatat lewat struk, pilih **Cocokkan** untuk menautkan keduanya.
4. Buka **Anggaran** untuk mengatur batas pengeluaran dan **Laporan** untuk melihat hasilnya.

### Format mutasi

Gunakan CSV rupiah berukuran maksimal 2 MB dengan pemisah titik koma atau koma. Tanggal menerima `DD/MM/YYYY` atau `YYYY-MM-DD`. Isi satu kolom nominal per baris. Jika pemisahnya koma, bungkus nilai yang mengandung koma dengan tanda kutip.

```csv
Tanggal;Keterangan;Debit;Kredit
16/12/2026;Belanja toko;25000;
17/12/2026;Transfer masuk;;100000
```

Akun lokal tidak memberi akses ke saldo bank secara langsung. Ekspor tiap bank dapat memiliki susunan kolom berbeda. Sesuaikan kolom dengan contoh di atas sebelum mengimpor.

### Notifikasi Android

Buka **Akun dan mutasi → Catat dari notifikasi**. Pilih satu aplikasi sumber dan buka pengaturan izin. Android memberi akses luas ke notifikasi perangkat. KantongKu menyaring sumber yang dipilih dan menyimpan hingga 100 draf terenkripsi berisi ID, waktu, jenis, dan nominal. Mengubah sumber menghapus antrean setelah konfirmasi.

Parser mengabaikan sejumlah pola seperti OTP, promosi, pembayaran gagal, dan nominal ganda. Format pemberitahuan dapat berubah atau menyembunyikan nominal. Periksa hasilnya dengan mutasi bank. Pengujian saat ini memakai pesan sintetis. Kecocokan dengan notifikasi bank asli pada HP fisik masih perlu diuji.

## Data dan cadangan

- Di web, buka sekali saat online dan tunggu status **Pemindai siap dipakai offline**. Paket Android menyertakan aset OCR.
- Buku kas disimpan lokal dengan AES-GCM dan kunci perangkat atau profil browser. PIN mengunci antarmuka. Data belum disinkronkan antarperangkat.
- Sebelum menghapus aplikasi, membersihkan data situs, atau pindah perangkat, ekspor JSON lewat **Pengaturan**. Impor JSON mengganti buku kas aktif. CSV dipakai untuk membaca data di aplikasi lain.
- File ekspor dapat dibaca tanpa PIN. Simpan di lokasi privat. Saat melaporkan bug, gunakan data buatan dan samarkan informasi keuangan.

## Menjalankan aplikasi

Gunakan Node.js 22.18+ atau 24, npm, dan Chrome untuk tes sistem. Jalankan dari direktori proyek.

```sh
npm ci
npm run dev
```

Buka [localhost:3000](http://localhost:3000). Gunakan HTTPS atau localhost untuk penyimpanan terenkripsi. Untuk menguji pemakaian offline di web, jalankan build produksi melalui `npm run build` lalu `npm run preview`.

| Perintah | Fungsi |
| --- | --- |
| `npm run lint` | Pemeriksaan tipe TypeScript |
| `npm run test:system` | Build dan tes Chrome untuk OCR offline, migrasi, saldo, PIN, pemulihan, serta pencocokan CSV |
| `npm run android:sync` | Build web dan salin aset ke proyek Capacitor |

### Android

Siapkan JDK 21 atau 22 dan Android SDK 36. Atur `ANDROID_HOME` atau `sdk.dir` dalam `android/local.properties`. Untuk Windows PowerShell gunakan perintah berikut.

```powershell
npm.cmd run android:sync
Set-Location android
.\gradlew.bat :app:assembleDebug
```

APK pengembangan berada di `android/app/build/outputs/apk/debug/app-debug.apk`. Di macOS atau Linux gunakan `./gradlew :app:assembleDebug`. Versi minimum Android 7.0 (API 24). Gunakan Android System WebView yang diperbarui.

## Struktur kode

- [Antarmuka React](src/components) dan [alur aplikasi](src/App.tsx)
- [Pembacaan struk](src/services/receiptParser.ts) dan [klasifikasi merchant](src/services/merchantClassifier.ts)
- [Impor mutasi](src/services/statement.ts) dan [penyimpanan lokal](src/services/vault.ts)
- [Layanan Android](android/app/src/main/java/id/kantongku/app) dan [tes sistem](system.test.mjs)

## Lisensi

MIT · [codebyghiats](https://github.com/codebyghiats)
