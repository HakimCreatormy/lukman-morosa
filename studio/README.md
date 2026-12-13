# Morosa Studio

App kerja reka bentuk sofa: spec, engineering, costing dan nota pengetahuan reka bentuk.
Ia duduk di sebelah app katalog Lukman Morosa dan app `designer/` dalam folder sendiri (`studio/`).
Ia guna database, cache dan setting sendiri, jadi ia tidak mengganggu app lain dalam laman yang sama.

- Versi: dipaparkan di halaman Utama (tekan nombor versi untuk "Apa yang baru").
- Bahasa: BM (default) / EN di **Lagi → Paparan → Bahasa**. Istilah teknikal kekal dalam English.
- Unit: metric (cm, mm, darjah, kg, m³). Mata wang RM, dengan pilihan USD (kadar ditetapkan sendiri).

## Buka app

Selepas GitHub Pages dihidupkan untuk repository ini (lihat README utama):

```
https://NAMA-ANDA.github.io/lukman-morosa/studio/
```

- **Telefon:** buka link dalam Chrome (Android) atau Safari (iPhone), kemudian *Add to Home Screen*.
  App berjalan seperti app biasa dan **berfungsi offline** selepas dibuka sekali.
- **Laptop:** buka link yang sama dalam Chrome/Edge. Boleh juga *Install* dari address bar.

## Data dan backup (penting)

- Semua data disimpan **dalam peranti ini sahaja** (IndexedDB browser). Tiada sync cloud.
  Telefon dan laptop ada data berasingan.
- **Lagi → Data anda → Simpan backup** muat turun satu fail `.json` yang mengandungi semua: model, foto, sketch, nota, kiraan dan My Standards.
  Simpan fail itu dalam Google Drive atau emel.
- **Pulih dari backup** menggantikan semua data dengan isi backup. Sebelum itu, app automatik muat turun salinan keselamatan data semasa.
- App akan mengingatkan jika lama tiada backup (bilangan hari boleh ditetapkan).
- Jika *site data* browser dipadam, data app turut hilang. Backup dahulu.
- Pindah ke peranti baru: *Simpan backup* di peranti lama, kemudian *Pulih dari backup* di peranti baru.

## My Standards sentiasa menang

- Semua default (dimension standard ikut kategori, tolerance, wastage, overhead, target margin, foam grade, senarai harga) berada di **My Standards** dan boleh diubah.
- Asalnya semua nombor **kosong**. App tidak mereka angka.
- Hanya beberapa julat *typical* yang terbina (seat height, seat depth, seat pitch, back angle, arm height). Julat ini sentiasa berlabel
  "typical, sahkan dengan standard anda sendiri". Bila standard sendiri diisi untuk sesuatu kategori, standard itu menggantikan julat typical.

## Import dari katalog

Kali pertama dibuka, app membaca model dan bahan dari app katalog Lukman Morosa dalam domain yang sama
(atau dari `../migrate.json`). Model yang diimport ada nota *"semak unit"*. Sesetengah dimension katalog kelihatan luar biasa,
jadi semak dahulu sebelum bergantung padanya. Import boleh diulang di **Lagi → Import sofa dari katalog**, dan ia tidak menduplikasi.

## Struktur fail

```
studio/
  index.html              Shell app (satu halaman)
  manifest.webmanifest    Install PWA
  sw.js                   Cache offline (hanya cache "studio-*")
  css/app.css             Rupa, tema cerah/gelap, print CSS (tech pack)
  data/                   DATA SAHAJA: mudah diubah, tiada logik
    defaults.js             Senarai default, standard kosong, julat typical
    spec-schema.js          Seksyen dan field spec (tambah field di sini)
    changelog.js            Isi "Apa yang baru"
  lang/                   Language pack
    ms.js, en.js
  js/
    core.js               Helper, preferences, i18n, router, modal/toast, ikon
    db.js                 IndexedDB, migrations, backup/restore, CSV, import katalog
    engine.js             Kiraan: foam, cost, fabric yield, design check, revision diff
    drawings.js           Lukisan SVG: side, front, overlay A/B, layout fabric
    sketch.js             Sketch sentuh (pressure, palm rejection, undo, trace foto)
    ui.js                 Komponen UI yang dikongsi
    print.js              Print / PDF tech pack
    app.js                Boot + senarai route
    views/                Satu halaman setiap fail
  tests/
    engine.test.js        Unit test (kiraan, migrations, liputan kunci bahasa)
    e2e.js                Smoke test browser (Playwright)
```

Tiada build step. Semua fail `<script>` biasa, jadi app boleh juga dibuka terus dari `file://` untuk ujian cepat
(service worker hanya berjalan di http/https).

## Tambah bahasa

1. Salin `lang/en.js` ke `lang/xx.js` (contoh `id.js`).
2. Tukar `MD.i18n.register('en', …)` kepada kod baru, dan isi `name`, `locale` serta `htmlLang`.
3. Terjemah nilai dalam `strings`. Jangan ubah kunci. Kunci yang tiada akan guna English.
4. Tambah `<script src="lang/xx.js"></script>` dalam `index.html` (selepas `en.js`) dan masukkan fail itu dalam senarai `FILES` di `sw.js`.

Bahasa baru akan muncul di **Lagi → Paparan → Bahasa** secara automatik.

## Tambah field spec

Tambah field dalam seksyen berkaitan di `data/spec-schema.js`, dan label dalam `lang/*.js` (`f.<key>`).
Rekod lama tidak perlu migration, kerana field kosong hanya dipaparkan sebagai "Belum diisi".

## Ubah struktur data (migrations)

Bila bentuk data sedia ada berubah (nama field ditukar atau dipindah):

1. Naikkan `MD.SCHEMA_VERSION` dalam `js/core.js`.
2. Tambah satu entri dalam `MD.migrations` di `js/db.js`, contoh:
   ```js
   { to: 2, note: 'cover.usage → cover.usageM',
     models: (m) => { if (m.cover && m.cover.usage != null) { m.cover.usageM = m.cover.usage; delete m.cover.usage; } return m; } }
   ```
3. Jangan padam data. Data yang tidak digunakan lagi dipindah ke `legacy`.

Sebelum migration, app menyimpan snapshot semua data teks (`snapshot_v<n>` dalam meta).
Fail backup dari versi lama akan dimigrate semasa import. Fail backup dari versi lebih baru akan ditolak.

Naikkan juga `MD.APP_VERSION`, `VERSION` dalam `sw.js`, dan tambah entri dalam `data/changelog.js`.

## Test

```bash
node --test studio/tests/engine.test.js
```

```bash
python3 -m http.server 8123
```

```bash
node studio/tests/e2e.js http://127.0.0.1:8123/studio/
```

(Test e2e perlukan Playwright + Chromium.)
