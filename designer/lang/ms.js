/* =========================================================================
   Morosa Designer: pek bahasa, Bahasa Melayu (default).
   Istilah teknikal kekal dalam English (frame, foam, density, cushion…).
   Kunci yang tiada di sini akan guna English.
   ========================================================================= */
MD.i18n.register('ms', {
  name: 'Bahasa Melayu',
  locale: 'ms-MY',
  htmlLang: 'ms',
  strings: {
    /* navigasi */
    'nav.home': 'Utama', 'nav.models': 'Model', 'nav.notes': 'Nota', 'nav.calc': 'Kira', 'nav.more': 'Lagi', 'nav.standards': 'My Standards',

    /* umum */
    'ui.ok': 'OK', 'ui.cancel': 'Batal', 'ui.close': 'Tutup', 'ui.save': 'Simpan', 'ui.saving': 'Menyimpan…', 'ui.edit': 'Edit', 'ui.delete': 'Padam', 'ui.add': 'Tambah', 'ui.create': 'Cipta',
    'ui.done': 'Siap', 'ui.back': 'Kembali', 'ui.total': 'Jumlah', 'ui.date': 'Tarikh', 'ui.seeAll': 'Lihat semua', 'ui.untitled': 'Tanpa nama', 'ui.notFound': 'Tidak dijumpai',
    'ui.error': 'Ada masalah', 'ui.discard': 'Ada perubahan belum disimpan. Buang perubahan itu?', 'ui.discardOk': 'Buang',
    'ui.typical': 'Typical {lo}–{hi} {unit}, sahkan dengan standard anda sendiri', 'ui.yourStd': 'Standard anda ({cat}): {v}',
    'ui.soft': 'lembut', 'ui.firm': 'keras',

    /* status */
    'status.concept': 'Konsep', 'status.prototype': 'Prototaip', 'status.approved': 'Diluluskan', 'status.discontinued': 'Dihentikan',

    /* dashboard */
    'home.newModel': 'Model baru', 'home.newNote': 'Nota baru', 'home.newCalc': 'Kiraan',
    'home.inDev': 'Dalam pembangunan', 'home.noDev': 'Tiada model dalam pembangunan', 'home.noDevText': 'Model konsep dan prototaip akan keluar di sini.',
    'home.recent': 'Baru diedit', 'home.noModels': 'Belum ada model.', 'home.pinned': 'Rujukan di-pin', 'home.noPins': 'Pin nota atau model untuk letak di sini.',
    'home.backupAgo': 'Backup terakhir {d} hari lepas. Simpan salinan sekarang.', 'home.backupNever': 'Belum ada backup. Simpan salinan data anda sekarang.',

    /* library */
    'lib.search': 'Cari nama, kod, frame, cover…', 'lib.allCats': 'Semua kategori', 'lib.sort': 'Susun', 'lib.all': 'Semua',
    'lib.sort.updated': 'Terakhir diedit', 'lib.sort.created': 'Terbaru', 'lib.sort.name': 'Nama', 'lib.sort.code': 'Kod',
    'lib.empty': 'Belum ada model', 'lib.emptyText': 'Cipta model pertama, atau import sofa dari app katalog di menu Lagi.', 'lib.noMatch': 'Tiada yang sepadan.',
    'lib.compare': 'Banding dua model', 'lib.pickTwo': 'Tekan dua model untuk dibanding ({n} daripada 2)',

    /* model */
    'model.new': 'Model baru', 'model.fillStd': 'Isi dimensions dari My Standards untuk kategori ini',
    'model.pin': 'Pin', 'model.duplicate': 'Duplicate', 'model.compare': 'Banding', 'model.print': 'Print tech pack',
    'model.updated': 'Dikemas kini', 'model.complete': 'Tech pack lengkap', 'model.missing': 'Belum diisi', 'model.checks': 'Semakan rekaan',
    'model.noIssues': 'Tiada isu pada geometri atau standard anda.', 'model.side': 'Side profile', 'model.front': 'Front view',
    'model.schematic': 'Lukisan skematik dari dimensions. Bukan lukisan potong.',
    'model.linkedNotes': 'Nota pengetahuan untuk model ini', 'model.noLinkedNotes': 'Belum ada nota dipautkan.',
    'model.dupText': 'Salin spec penuh, cushion, cost dan gambar ke konsep baru. Revision history bermula semula.',
    'model.copySuffix': '(salinan)', 'model.duplicated': 'Siap duplicate. Anda kini di salinan baru.',
    'model.delAsk': 'Padam “{name}” bersama gambar, sketch dan history? Tak boleh undo.', 'model.deleted': 'Model dipadam',

    'model.printShort': 'Print', 'model.emptyFields': 'Belum diisi: {list}', 'model.secEmpty': 'Belum ada apa-apa diisi.',
    /* bahagian */
    'sec.overview': 'Ringkasan', 'sec.identity': 'Identiti & brief', 'sec.dims': 'Dimensions', 'sec.frame': 'Frame', 'sec.suspension': 'Suspension',
    'sec.cushions': 'Cushion & foam', 'sec.cover': 'Cover', 'sec.hardware': 'Legs & hardware', 'sec.mechanism': 'Mechanism', 'sec.comfort': 'Comfort',
    'sec.cost': 'Kos', 'sec.media': 'Gambar & sketch', 'sec.notes': 'Nota', 'sec.history': 'Revision history',

    /* medan */
    'f.name': 'Nama', 'f.code': 'Kod', 'f.category': 'Kategori', 'f.status': 'Status', 'f.collection': 'Koleksi', 'f.brief': 'Hala tuju rekaan / brief',
    'f.dims.overallW': 'Lebar keseluruhan', 'f.dims.overallD': 'Dalam keseluruhan', 'f.dims.overallH': 'Tinggi keseluruhan', 'f.dims.seatH': 'Seat height',
    'f.dims.seatD': 'Seat depth', 'f.dims.seatW': 'Seat width', 'f.dims.seatPitch': 'Seat pitch', 'f.dims.backAngle': 'Back angle',
    'f.dims.backT': 'Tebal back', 'f.dims.armH': 'Arm height', 'f.dims.armW': 'Arm width', 'f.dims.legH': 'Leg height',
    'f.frame.primary': 'Kayu / bahan utama', 'f.frame.secondary': 'Bahan kedua', 'f.frame.ply': 'Spec ply / board', 'f.frame.moisture': 'Sasaran moisture content',
    'f.frame.joinery': 'Joinery & fixing', 'f.frame.load': 'Sasaran load / test', 'f.frame.notes': 'Nota frame',
    'f.suspension.seatType': 'Suspension seat', 'f.suspension.seatSpec': 'Spec seat (gauge, pitch, bilangan)', 'f.suspension.backType': 'Suspension back',
    'f.suspension.backSpec': 'Spec back', 'f.suspension.notes': 'Nota suspension',
    'f.foamNotes': 'Nota foam & cushion',
    'f.cover.type': 'Jenis cover', 'f.cover.ref': 'Pembekal / kod', 'f.cover.composition': 'Komposisi', 'f.cover.width': 'Lebar roll',
    'f.cover.repeatV': 'Pattern repeat (menegak)', 'f.cover.repeatH': 'Pattern repeat (melintang)', 'f.cover.direction': 'Arah / pile',
    'f.cover.rubs': 'Martindale', 'f.cover.weight': 'Berat', 'f.cover.usageM': 'Penggunaan (fabric)', 'f.cover.usageSqft': 'Penggunaan (leather)',
    'f.cover.sewing': 'Butiran jahitan & seam', 'f.cover.notes': 'Nota cover',
    'f.mechanism.type': 'Mechanism', 'f.mechanism.brand': 'Jenama / model', 'f.mechanism.spec': 'Spec', 'f.mechanism.notes': 'Nota mechanism',
    'f.comfort.seatFeel': 'Rasa seat', 'f.comfort.backFeel': 'Rasa back', 'f.comfort.sink': 'Sink / settle', 'f.comfort.notes': 'Nota comfort',
    'f.notes': 'Nota umum',

    /* bantuan medan */
    'h.dims.seatH': 'Lantai ke atas seat, tanpa tekanan.', 'h.dims.seatD': 'Tepi depan seat ke muka back cushion.', 'h.dims.seatW': 'Dalam antara arm.',
    'h.dims.seatPitch': 'Kecondongan seat ke belakang.', 'h.dims.backAngle': 'Sudut antara seat dan back.', 'h.dims.backT': 'Back frame + back cushion, pada aras seat.',
    'h.dims.armH': 'Lantai ke atas arm.',

    /* cushion */
    'cush.none': 'Belum ada cushion.', 'cush.name': 'Cushion', 'cush.qty': 'Qty', 'cush.size': 'Saiz potong W×D (cm)', 'cush.build': 'Binaan (layer, cm)',
    'cush.w': 'Lebar', 'cush.d': 'Dalam', 'cush.t': 'Tebal', 'cush.wrap': 'Wrap', 'cush.fill': 'Fill / casing', 'cush.layers': 'Layer foam',
    'cush.grade': 'Gred foam', 'cush.manual': 'Manual (isi density)', 'cush.density': 'Density', 'cush.priceKg': 'Harga', 'cush.lw': 'W layer (jika lain)',
    'cush.ld': 'D layer (jika lain)', 'cush.addLayer': 'Tambah layer', 'cush.add': 'Tambah cushion', 'cush.noPrice': 'harga tiada',
    'cush.partial': 'Ada layer tanpa density atau harga, jadi jumlah ini minimum. Isi dalam My Standards → Gred foam.',
    'cush.noLib': 'Senarai gred foam anda kosong. Isi sekali dalam My Standards, kemudian pilih di sini.', 'cush.manualFoam': 'Foam (gred manual)',

    /* hardware */
    'hw.none': 'Belum ada legs atau hardware.', 'hw.item': 'Item', 'hw.spec': 'Spec', 'hw.finish': 'Finish', 'hw.qty': 'Qty', 'hw.add': 'Tambah item',

    /* kos */
    'cost.none': 'Belum ada baris kos.', 'cost.group': 'Kumpulan', 'cost.item': 'Item', 'cost.qty': 'Qty', 'cost.unit': 'Unit', 'cost.unitCost': 'Kos seunit',
    'cost.wastePct': 'Wastage %', 'cost.materials': 'Bahan (bersih)', 'cost.waste': 'Wastage', 'cost.overhead': 'Overhead', 'cost.total': 'Jumlah kos',
    'cost.target': 'Harga pada sasaran margin ({m})', 'cost.price': 'Harga jual', 'cost.actual': 'Margin sebenar', 'cost.markup': 'markup',
    'cost.add': 'Tambah baris', 'cost.fromFoam': 'Ambil foam dari cushion', 'cost.noFoam': 'Belum ada isipadu foam dalam cushion.', 'cost.foamAdded': 'Baris foam dikemas kini dari cushion',
    'cost.overheadPct': 'Overhead %', 'cost.marginPct': 'Sasaran margin %', 'cost.notes': 'Nota',
    'cost.stdHint': 'Wastage / overhead / margin yang kosong guna My Standards (nampak sebagai teks kelabu).',

    /* kumpulan kos */
    'group.frame': 'Frame', 'group.foam': 'Foam', 'group.suspension': 'Suspension', 'group.fabric': 'Fabric', 'group.leather': 'Leather', 'group.hardware': 'Hardware & legs',
    'group.mechanism': 'Mechanism', 'group.consumable': 'Bahan habis guna', 'group.labour': 'Upah', 'group.packing': 'Packing', 'group.other': 'Lain-lain',

    /* revision */
    'rev.why': 'Kenapa ubah? (pilihan)', 'rev.whyPh': 'cth. prototaip terlalu dalam, kurangkan seat depth 3 cm',
    'rev.saved': 'Disimpan sebagai revision R{no}', 'rev.noChange': 'Tiada perubahan untuk disimpan', 'rev.create': 'Dicipta', 'rev.import': 'Diimport', 'rev.duplicate': 'Duplicate',
    'rev.edit': 'Diedit', 'rev.status': 'Status', 'rev.listChanged': '{f} dikemas kini ({a} → {b} item)', 'rev.dupFrom': 'Berasaskan {code} R{rev}',
    'rev.importedCatalog': 'Diimport dari katalog Lukman Morosa. Semak unit dimensions.', 'rev.changes': 'Perubahan',

    /* semakan */
    'chk.armBelowSeat': 'Arm height {arm} tidak lebih tinggi dari seat height {seat}.',
    'chk.legAboveSeat': 'Leg height {leg} tidak lebih rendah dari seat height {seat}.',
    'chk.heightBelowSeat': 'Tinggi keseluruhan {h} tidak lebih tinggi dari seat height {seat}.',
    'chk.seatDeeper': 'Seat depth {seat} tidak kurang dari dalam keseluruhan {overall}.',
    'chk.seatWider': 'Seat width {seat} lebih dari lebar keseluruhan {overall}.',
    'chk.armAboveTop': 'Arm height {arm} lebih tinggi dari tinggi keseluruhan {h}. Memang sengaja?',
    'chk.backAngle': 'Back angle {v}° di luar 90–135°. Semak titik ukur.',
    'chk.pitchForward': 'Seat pitch {v}° condong ke depan.',
    'chk.widthChain': 'Lebar tak sepadan: seat {seat} + 2 × arm {arm} = {calc}, keseluruhan {overall}.',
    'chk.rakeDepth': 'Pada {angle}°, muka back sampai {need} cm dari depan, lebih dari dalam keseluruhan {overall}. Tambah dalam atau kurangkan rake.',
    'chk.offStandard': '{field} {v} beza {diff} dari standard {cat} anda ({std}).',
    'chk.outsideTypical': '{field} {v} di luar typical {lo}–{hi}. Typical sahaja, sahkan dengan standard anda.',
    'chk.reclinerNoMech': 'Kategori recliner tapi mechanism belum diisi.',
    'chk.costNoPrice': '{count} baris kos ada qty tapi tiada kos seunit.',
    'chk.foamNoGrade': 'Ada layer foam tanpa gred atau density, jadi berat dan kos belum lengkap.',

    /* media */
    'media.addPhoto': 'Tambah gambar', 'media.newSketch': 'Sketch baru', 'media.none': 'Belum ada gambar atau sketch.', 'media.photo': 'Gambar', 'media.sketch': 'Sketch',
    'media.cover': 'Utama', 'media.caption': 'Kapsyen', 'media.drawOver': 'Sketch atas gambar', 'media.editSketch': 'Edit sketch', 'media.setCover': 'Jadikan gambar utama',
    'media.delAsk': 'Padam imej ini?', 'media.added': 'Disimpan',

    /* sketch */
    'sk.title': 'Sketch', 'sk.pen': 'Pen', 'sk.line': 'Garis lurus', 'sk.marker': 'Marker', 'sk.eraser': 'Pemadam', 'sk.undo': 'Undo', 'sk.redo': 'Redo',
    'sk.grid': 'Grid', 'sk.fade': 'Pudarkan gambar', 'sk.clear': 'Kosongkan', 'sk.clearAsk': 'Kosongkan seluruh sketch?', 'sk.size': 'Saiz',

    /* banding */
    'cmp.title': 'Banding', 'cmp.pick': 'Pilih model', 'cmp.pickTwo': 'Pilih dua model', 'cmp.needTwo': 'Perlu sekurang-kurangnya dua model.',
    'cmp.swap': 'Tukar', 'cmp.onlyDiff': 'Beza sahaja', 'cmp.field': 'Medan', 'cmp.same': 'Tiada beza.', 'cmp.derived': 'Dikira',
    'cmp.complete': 'Tech pack lengkap', 'cmp.cushions': 'Cushion', 'cmp.foamVol': 'Isipadu foam', 'cmp.foamKg': 'Berat foam', 'cmp.costTotal': 'Jumlah kos',
    'cmp.target': 'Harga pada sasaran margin', 'cmp.price': 'Harga jual', 'cmp.margin': 'Margin sebenar', 'cmp.rev': 'Revision',

    /* nota */
    'notes.search': 'Cari nota…', 'notes.empty': 'Belum ada nota', 'notes.emptyText': 'Catat apa yang anda tahu: pengajaran, fakta pembekal, rujukan.',
    'notes.title': 'Tajuk', 'notes.cat': 'Kategori', 'notes.tags': 'Tag', 'notes.tagsPh': 'pisah dengan koma', 'notes.model': 'Model berkaitan', 'notes.pin': 'Pin ke Utama',
    'notes.pinned': 'Di-pin', 'notes.body': 'Nota', 'notes.bodyPh': '# Tajuk kecil\n- poin\n**tebal**', 'notes.saved': 'Nota disimpan', 'notes.delAsk': 'Padam nota “{name}”?',
    'notecat.frame': 'Frame', 'notecat.foam': 'Foam', 'notecat.suspension': 'Suspension', 'notecat.cover': 'Cover', 'notecat.comfort': 'Comfort',
    'notecat.mechanism': 'Mechanism', 'notecat.costing': 'Kos', 'notecat.supplier': 'Pembekal', 'notecat.lesson': 'Pengajaran', 'notecat.idea': 'Idea',
    'notecat.reference': 'Rujukan', 'notecat.other': 'Lain-lain',

    /* kalkulator */
    'calc.foam': 'Foam', 'calc.foamDesc': 'Isipadu, berat dan kos kepingan foam', 'calc.fabric': 'Fabric yield', 'calc.fabricDesc': 'Meter dari saiz panel',
    'calc.price': 'Kos → harga', 'calc.priceDesc': 'Margin, markup dan harga', 'calc.convert': 'Tukar unit', 'calc.convertDesc': 'cm / inci, m² / sq ft, density',
    'calc.saved': 'Kiraan disimpan', 'calc.noneSaved': 'Belum ada yang disimpan.', 'calc.save': 'Simpan kiraan', 'calc.savedOk': 'Kiraan disimpan', 'calc.delAsk': 'Padam kiraan ini?',
    'calc.piece': 'Kepingan', 'calc.addPiece': 'Tambah kepingan', 'calc.result': 'Hasil', 'calc.wastePct': 'Wastage %', 'calc.vol': 'Isipadu', 'calc.kg': 'Berat',
    'calc.costNet': 'Kos (bersih)', 'calc.costWaste': 'Kos termasuk {w}% wastage', 'calc.fromModel': 'Ambil lebar roll dan repeat dari model',
    'calc.rotate': 'Panel boleh pusing 90° (non-directional)', 'calc.fabricHint': 'Melintang = ikut lebar roll. Memanjang = ikut panjang roll.',
    'calc.panel': 'Panel', 'calc.across': 'Melintang roll', 'calc.along': 'Memanjang roll', 'calc.addPanel': 'Tambah panel', 'calc.needWidth': 'Isi lebar roll.',
    'calc.metres': 'Meter termasuk {w}% wastage', 'calc.raw': 'Meter (bersih)', 'calc.util': 'Fabric digunakan', 'calc.pieces': 'Panel',
    'calc.unplaced': '{n} panel lebih lebar dari roll dan tidak dikira.', 'calc.estimate': 'Anggaran susunan rak untuk kos. Marker plan anda adalah angka sebenar.',
    'calc.cost': 'Kos', 'calc.markupPct': 'Markup %', 'calc.checkPrice': 'Semak harga', 'calc.totalCost': 'Kos termasuk overhead',
    'calc.atMargin': 'Harga pada margin {m}', 'calc.atMarkup': 'Harga pada markup {m}', 'calc.priceGives': 'Harga itu memberi', 'calc.marginNote': 'Margin dikira atas harga jual. Markup dikira atas kos.',

    /* standards */
    'std.intro': 'Angka anda sendiri. Setiap default dan semakan dalam app guna angka ini. Disimpan semasa menaip.', 'std.saved': 'Disimpan',
    'std.dims': 'Standard dimensions', 'std.dimsText': 'Standard anda ikut kategori. Model baru boleh bermula dari sini, dan model yang lari akan ditanda.',
    'std.tolerance': 'Tanda jika beza lebih dari', 'std.tolCm': 'Toleransi panjang', 'std.tolDeg': 'Toleransi sudut',
    'std.costing': 'Kos', 'std.wastage': 'Wastage % ikut kumpulan', 'std.margins': 'Overhead & margin',
    'std.overheadHint': '% ditambah atas kos langsung.', 'std.marginHint': '% margin kasar atas harga jual.',
    'std.currency': 'Mata wang', 'std.usdRate': 'Kadar tukaran (RM untuk 1 USD)', 'std.usdHint': 'Kadar anda, kemas kini bila berubah.', 'std.showUsd': 'Tunjuk USD di sebelah RM',
    'std.foams': 'Gred foam', 'std.noFoams': 'Belum ada gred foam. Tambah gred yang anda guna (density, hardness, harga).', 'std.foam': 'Gred foam',
    'std.materials': 'Senarai harga', 'std.noMaterials': 'Belum ada bahan. Item di sini boleh dipilih dalam mana-mana cost sheet.', 'std.material': 'Bahan / item',
    'std.categories': 'Kategori', 'std.newCat': 'Kategori baru', 'std.name': 'Nama', 'std.type': 'Jenis', 'std.hardness': 'Hardness', 'std.price': 'Harga',
    'std.basis': 'Harga per', 'std.perKg': 'kg', 'std.perM3': 'm³', 'std.supplier': 'Pembekal',
    'std.delFoamAsk': 'Padam gred foam “{name}”? Cushion yang guna gred ini akan hilang density dan harganya.', 'std.delMatAsk': 'Padam “{name}” dari senarai harga?',
    'std.delCatAsk': 'Padam kategori “{c}”?', 'std.delCatUsed': '{n} model guna “{c}”. Model itu kekal dengan kategori ini, tapi ia keluar dari senarai. Padam?',

    /* tetapan */
    'set.stdDesc': 'Dimensions, wastage, margin, gred foam, senarai harga', 'set.whatsnew': 'Apa yang baru', 'set.display': 'Paparan',
    'set.language': 'Bahasa', 'set.theme': 'Tema', 'set.light': 'Cerah', 'set.dark': 'Gelap', 'set.auto': 'Auto', 'set.textSize': 'Saiz teks',
    'set.data': 'Data anda', 'set.dataText': 'Semua data disimpan dalam peranti ini sahaja. Simpan fail backup selalu dan letak di tempat selamat (Drive, emel kepada diri sendiri).',
    'set.export': 'Simpan backup', 'set.import': 'Pulih dari backup', 'set.exported': 'Backup disimpan', 'set.lastBackup': 'Backup terakhir', 'set.never': 'belum pernah',
    'set.remind': 'Ingatkan backup setiap', 'set.days': '{n} hari', 'set.off': 'Tutup',
    'set.csvModels': 'Model', 'set.csvCost': 'Baris kos', 'set.csvNotes': 'Nota',
    'set.catalog': 'Katalog Lukman Morosa', 'set.catalogBtn': 'Import sofa dari katalog', 'set.catalogDone': '{m} model dan {k} bahan diimport dari katalog',
    'set.catalogNothing': 'Tiada yang baru untuk diimport.', 'set.catalogNone': 'Data katalog tiada dalam peranti ini. Pilih fail backup katalog?', 'set.pickFile': 'Pilih fail',
    'set.importAsk': 'Pulihkan backup ini ({m} model, {n} nota, {p} gambar/sketch, disimpan {date})? Semua data dalam app akan diganti.',
    'set.importSafety': 'Data semasa anda akan disimpan ke fail backup dahulu.', 'set.imported': '{m} model dan {n} nota dipulihkan', 'set.importFail': 'Gagal pulih, tiada apa-apa diubah.',
    'set.about': 'Tentang', 'set.version': 'Versi', 'set.schema': 'Skema data', 'set.media': 'Gambar & sketch', 'set.storage': 'Storan digunakan',
    'set.persist': 'Dilindungi dari pembersihan automatik', 'set.persistYes': 'Ya, browser akan simpan data ini', 'set.persistNo': 'Belum. Install app ke home screen, dan simpan backup',

    /* print */
    'print.photos': 'Sertakan gambar', 'print.cost': 'Sertakan kos', 'print.history': 'Sertakan revision history', 'print.techPack': 'Tech pack', 'print.printed': 'Dicetak',

    /* storan */
    'db.blocked': 'Tutup tab Morosa Designer yang lain untuk siapkan kemas kini.', 'db.reload': 'Versi baru dibuka di tab lain. Reload tab ini.',
    'db.full': 'Storan peranti penuh. Padam gambar besar atau kosongkan ruang.', 'db.fail': 'Storan tidak dapat dibuka',
    'db.newer': 'Data ini disimpan oleh versi Morosa Designer yang lebih baru. Kemas kini app sebelum edit.', 'db.migrated': 'Data dinaik taraf dari skema {a} ke {b}. Salinan keselamatan disimpan.',
    'backup.badFile': 'Ini bukan fail backup Morosa Designer.', 'backup.newer': 'Backup ini dari versi lebih baru. Kemas kini app dahulu.'
  }
});
