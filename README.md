# Lukman Morosa: app katalog sofa

App katalog sofa bertema angkasa. Boleh di-install dalam phone (Android dan iPhone) dan komputer.

## Langkah 1: Upload ke GitHub

1. Login ke **github.com** dan buat akaun jika belum ada.
2. Tekan **+** (atas kanan), kemudian **New repository**.
3. Nama repository: `lukman-morosa`. Pilih **Public**. Tekan **Create repository**.
4. Tekan link **uploading an existing file** (dalam phone: **Add file → Upload files**).
5. Extract zip `lukman-morosa-app.zip` dahulu (Android: app **Files**, tekan zip → **Extract**. iPhone: app **Files**, tekan zip sekali).
   Kemudian tekan **choose your files** dan pilih **semua 10 fail** dalam folder tersebut sekali gus.
   Tiada folder lain, jadi `index.html` terus berada di atas.
6. Tekan **Commit changes**.

## Langkah 2: Hidupkan GitHub Pages

1. Dalam repository, tekan **Settings**, kemudian **Pages** (menu kiri).
2. Di bawah **Branch**, pilih `main` dan folder `/ (root)`. Tekan **Save**.
3. Tunggu 1 hingga 2 minit. Link app anda akan keluar di atas, contohnya:
   `https://NAMA-ANDA.github.io/lukman-morosa/`

## Langkah 3: Install dalam phone

- **Android (Chrome):** buka link app, tekan **Install app** dalam app, atau ⋮ → **Install app**.
- **iPhone (Safari):** buka link app, tekan **Share** → **Add to Home Screen** → **Add**.

Sekarang app ada ikon sendiri dan dibuka penuh skrin seperti app biasa.

> Tanpa Langkah 4, data disimpan dalam phone itu sahaja. Guna **Menu → Download backup** untuk simpan salinan.

## Langkah 4 (pilihan): Kongsi satu katalog untuk semua phone

Ikut langkah ini supaya semua phone dan komputer nampak sofa dan order yang sama.

1. Pergi ke **console.firebase.google.com**, kemudian **Create a project**. Nama: `lukman-morosa`. Google Analytics boleh dimatikan.
2. **Build → Authentication → Get started → Email/Password**: hidupkan dan tekan **Save**.
   Kemudian tab **Users → Add user**: masukkan email dan kata laluan untuk anda (dan pekerja yang dibenarkan).
3. **Build → Firestore Database → Create database**. Pilih lokasi `asia-southeast1 (Singapore)`, kemudian **production mode**.
4. Dalam Firestore, tab **Rules**: padam semua dan tampal ini, kemudian tekan **Publish**:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{section}/{id} {
         allow read, write: if request.auth != null
           && section in ['sofas', 'materials', 'settings', 'quotes'];
       }
     }
   }
   ```

5. **Project settings** (ikon gear) → **Your apps** → ikon **</>** (Web). Nama app: `morosa`. Tekan **Register app**.
   Salin bahagian `firebaseConfig = { ... }`.
6. Di GitHub, buka fail `firebase-config.js` dan tekan ikon pensel (Edit). Tukar baris terakhir menjadi:

   ```js
   window.FIREBASE_CONFIG = {
     apiKey: "....",
     authDomain: "....",
     projectId: "....",
     storageBucket: "....",
     messagingSenderId: "....",
     appId: "...."
   };
   ```

   Tekan **Commit changes**. Tunggu 1 hingga 2 minit.
7. Dalam **Authentication → Settings → Authorized domains**, tambah `NAMA-ANDA.github.io`.
8. Buka app dan login dengan email dan kata laluan dari langkah 2.

Data yang dah ada dalam phone sebelum ini: guna **Menu → Download backup** dahulu, kemudian selepas login, **Menu → Restore from backup**.

Firebase percuma untuk penggunaan kecil (plan Spark). Kunci `apiKey` dalam fail ini memang selamat didedahkan; keselamatan dijaga oleh login dan Rules di atas.

## Fail dalam app ini

| Fail | Guna |
|---|---|
| `index.html` | App itu sendiri |
| `firebase-config.js` | Tetapan kongsi data online (Langkah 4) |
| `manifest.webmanifest` | Nama dan ikon app untuk install |
| `sw.js` | Supaya app boleh dibuka tanpa internet |
| `icon-*.png`, `apple-touch-icon.png` | Ikon app |

## Ciri dalam Menu

- **Customer view**: sorok butang Edit/Remove, order, harga material dan pembekal. Tekan **Exit customer view** (bawah kanan) untuk keluar.
- **Quotations**: senarai sebut harga. Buat baru dari halaman sofa, **Make quotation**. Boleh hantar terus ke WhatsApp customer atau kongsi sebagai gambar.
- **Statistics**: jumlah model, unit, sofa paling laris, warna paling popular, sebut harga bulan ini.
- **Bahasa Melayu / English**: tukar bahasa app.
- Kalau data simpan dalam phone sahaja, app akan ingatkan untuk backup setiap 7 hari.

## Morosa Designer v3 (folder `designer/`)

Studio reka bentuk sofa, dibina semula dari awal (v3). Ia tidak menyentuh katalog, dan butang Designer/Catalog terus berfungsi.

- Link: `https://NAMA-ANDA.github.io/lukman-morosa/designer/` (boleh di-install dan berfungsi tanpa internet selepas lawatan pertama).
- Semua data disimpan dalam peranti (IndexedDB) dengan nombor skema dan migrasi, jadi naik taraf tidak memadam apa-apa. Muat turun sandaran dari **Settings** setiap minggu.
- Kali pertama dibuka, reka bentuk, revisi, foto, nota dan kadar kos dari Designer lama dibawa masuk secara automatik. Data lama tidak diubah.
- Versi dan senarai perubahan: `designer/version.js`. Setiap naik taraf: naikkan `VERSION` di situ dan dalam `designer/sw.js`.

Struktur: `core/` (data, unit, storan, undo), `ui/` (halaman), `help/` (bantuan), `i18n/` (EN/BM), `css/`.

## Morosa Designer lama, v2 (folder `designer/v2/`)

Versi lama kekal di `.../designer/v2/` tanpa perubahan fungsi, untuk rujukan sehingga semua cirinya ada dalam v3.

App kedua, khas untuk reka bentuk sofa: bentuk dan ukuran, lukisan depan/sisi/atas dengan dimensi, paparan 3D, semakan ergonomik, spesifikasi, senarai potongan rangka dan foam, anggaran kain, kos dan nota pengetahuan. Ia tidak menyentuh katalog.

- Link: `https://NAMA-ANDA.github.io/lukman-morosa/designer/v2/`.
- Guna login yang sama dengan katalog, dan baca material serta sofa dari katalog.
- Untuk simpan reka bentuk online, dalam Firestore **Rules** tambah `'designs'` dalam senarai, kemudian **Publish**:

  ```
  && section in ['sofas', 'materials', 'settings', 'quotes', 'designs'];
  ```

  Tanpa langkah ini, reka bentuk disimpan dalam peranti itu sahaja (guna **Menu → Download backup**).
- Harga bahan (kayu, foam, kain, upah) diisi di halaman **Rates**. Semua kiraan adalah anggaran untuk perancangan; semak dengan prototaip pertama.
