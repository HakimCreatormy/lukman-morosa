/* =========================================================================
   Morosa Designer: language pack, English.
   To add a language: copy this file to lang/<code>.js, change the code,
   name and locale, translate the right-hand side, then add one
   <script src="lang/<code>.js"> line in index.html. Missing keys fall back
   to English. {name} placeholders are filled in by the app.
   ========================================================================= */
MD.i18n.register('en', {
  name: 'English',
  locale: 'en-GB',
  htmlLang: 'en',
  strings: {
    /* navigation */
    'nav.home': 'Dashboard', 'nav.models': 'Models', 'nav.notes': 'Notes', 'nav.calc': 'Calculate', 'nav.more': 'More', 'nav.standards': 'My Standards',

    /* common */
    'ui.ok': 'OK', 'ui.cancel': 'Cancel', 'ui.close': 'Close', 'ui.save': 'Save', 'ui.saving': 'Saving…', 'ui.edit': 'Edit', 'ui.delete': 'Delete', 'ui.add': 'Add', 'ui.create': 'Create',
    'ui.done': 'Done', 'ui.back': 'Back', 'ui.total': 'Total', 'ui.date': 'Date', 'ui.seeAll': 'See all', 'ui.untitled': 'Untitled', 'ui.notFound': 'Not found',
    'ui.error': 'Something went wrong', 'ui.discard': 'You have unsaved changes. Discard them?', 'ui.discardOk': 'Discard',
    'ui.typical': 'Typical {lo}–{hi} {unit}, verify with your own standard', 'ui.yourStd': 'Your standard ({cat}): {v}',
    'ui.soft': 'soft', 'ui.firm': 'firm',

    /* status */
    'status.concept': 'Concept', 'status.prototype': 'Prototype', 'status.approved': 'Approved', 'status.discontinued': 'Discontinued',

    /* dashboard */
    'home.newModel': 'New model', 'home.newNote': 'New note', 'home.newCalc': 'Calculation',
    'home.inDev': 'In development', 'home.noDev': 'Nothing in development', 'home.noDevText': 'Concepts and prototypes show here.',
    'home.recent': 'Recently edited', 'home.noModels': 'No models yet.', 'home.pinned': 'Pinned references', 'home.noPins': 'Pin a note or model to keep it here.',
    'home.backupAgo': 'Last backup was {d} days ago. Save a copy now.', 'home.backupNever': 'No backup yet. Save a copy of your data now.',

    /* library */
    'lib.search': 'Search name, code, frame, cover…', 'lib.allCats': 'All categories', 'lib.sort': 'Sort', 'lib.all': 'All',
    'lib.sort.updated': 'Last edited', 'lib.sort.created': 'Newest', 'lib.sort.name': 'Name', 'lib.sort.code': 'Code',
    'lib.empty': 'No models yet', 'lib.emptyText': 'Create your first model, or import your catalog sofas from More.', 'lib.noMatch': 'Nothing matches.',
    'lib.compare': 'Compare two models', 'lib.pickTwo': 'Tap two models to compare ({n} of 2)',

    /* model */
    'model.new': 'New model', 'model.fillStd': 'Fill dimensions from My Standards for this category',
    'model.pin': 'Pin', 'model.duplicate': 'Duplicate', 'model.compare': 'Compare', 'model.print': 'Print tech pack',
    'model.updated': 'Updated', 'model.complete': 'Tech pack complete', 'model.missing': 'Missing', 'model.checks': 'Design checks',
    'model.noIssues': 'No issues found against geometry or your standards.', 'model.side': 'Side profile', 'model.front': 'Front view',
    'model.schematic': 'Schematic drawn from the dimensions. Not a cutting drawing.',
    'model.linkedNotes': 'Knowledge notes for this model', 'model.noLinkedNotes': 'No notes linked yet.',
    'model.dupText': 'Copies the full spec, cushions, cost and photos into a new concept. Revision history starts fresh.',
    'model.copySuffix': '(copy)', 'model.duplicated': 'Duplicated. You are now editing the copy.',
    'model.delAsk': 'Delete “{name}” with its photos, sketches and history? This cannot be undone.', 'model.deleted': 'Model deleted',

    'model.printShort': 'Print', 'model.emptyFields': 'Not filled: {list}', 'model.secEmpty': 'Nothing specified yet.',
    /* sections */
    'sec.overview': 'Overview', 'sec.identity': 'Identity & brief', 'sec.dims': 'Dimensions', 'sec.frame': 'Frame', 'sec.suspension': 'Suspension',
    'sec.cushions': 'Cushions & foam', 'sec.cover': 'Cover', 'sec.hardware': 'Legs & hardware', 'sec.mechanism': 'Mechanism', 'sec.comfort': 'Comfort',
    'sec.cost': 'Costing', 'sec.media': 'Photos & sketches', 'sec.notes': 'Notes', 'sec.history': 'Revision history',

    /* fields */
    'f.name': 'Name', 'f.code': 'Code', 'f.category': 'Category', 'f.status': 'Status', 'f.collection': 'Collection', 'f.brief': 'Design intent / brief',
    'f.dims.overallW': 'Overall width', 'f.dims.overallD': 'Overall depth', 'f.dims.overallH': 'Overall height', 'f.dims.seatH': 'Seat height',
    'f.dims.seatD': 'Seat depth', 'f.dims.seatW': 'Seat width', 'f.dims.seatPitch': 'Seat pitch', 'f.dims.backAngle': 'Back angle',
    'f.dims.backT': 'Back thickness', 'f.dims.armH': 'Arm height', 'f.dims.armW': 'Arm width', 'f.dims.legH': 'Leg height',
    'f.frame.primary': 'Main timber / material', 'f.frame.secondary': 'Secondary material', 'f.frame.ply': 'Ply / board spec', 'f.frame.moisture': 'Moisture content target',
    'f.frame.joinery': 'Joinery & fixing', 'f.frame.load': 'Load / test target', 'f.frame.notes': 'Frame notes',
    'f.suspension.seatType': 'Seat suspension', 'f.suspension.seatSpec': 'Seat spec (gauge, pitch, qty)', 'f.suspension.backType': 'Back suspension',
    'f.suspension.backSpec': 'Back spec', 'f.suspension.notes': 'Suspension notes',
    'f.foamNotes': 'Foam & cushion notes',
    'f.cover.type': 'Cover type', 'f.cover.ref': 'Supplier / code', 'f.cover.composition': 'Composition', 'f.cover.width': 'Roll width',
    'f.cover.repeatV': 'Pattern repeat (vertical)', 'f.cover.repeatH': 'Pattern repeat (horizontal)', 'f.cover.direction': 'Direction / pile',
    'f.cover.rubs': 'Martindale', 'f.cover.weight': 'Weight', 'f.cover.usageM': 'Usage (fabric)', 'f.cover.usageSqft': 'Usage (leather)',
    'f.cover.sewing': 'Seams & sewing detail', 'f.cover.notes': 'Cover notes',
    'f.mechanism.type': 'Mechanism', 'f.mechanism.brand': 'Brand / model', 'f.mechanism.spec': 'Spec', 'f.mechanism.notes': 'Mechanism notes',
    'f.comfort.seatFeel': 'Seat feel', 'f.comfort.backFeel': 'Back feel', 'f.comfort.sink': 'Sink / settle', 'f.comfort.notes': 'Comfort notes',
    'f.notes': 'General notes',

    /* field help */
    'h.dims.seatH': 'Floor to top of seat, uncompressed.', 'h.dims.seatD': 'Seat front edge to back cushion face.', 'h.dims.seatW': 'Inside arms.',
    'h.dims.seatPitch': 'Seat rake toward the back.', 'h.dims.backAngle': 'Angle between seat and back.', 'h.dims.backT': 'Back frame + back cushion, at seat level.',
    'h.dims.armH': 'Floor to top of arm.',

    /* cushions */
    'cush.none': 'No cushions specified.', 'cush.name': 'Cushion', 'cush.qty': 'Qty', 'cush.size': 'Cut size W×D (cm)', 'cush.build': 'Build (layers, cm)',
    'cush.w': 'Width', 'cush.d': 'Depth', 'cush.t': 'Thickness', 'cush.wrap': 'Wrap', 'cush.fill': 'Fill / casing', 'cush.layers': 'Foam layers',
    'cush.grade': 'Foam grade', 'cush.manual': 'Manual (enter density)', 'cush.density': 'Density', 'cush.priceKg': 'Price', 'cush.lw': 'Layer W (if different)',
    'cush.ld': 'Layer D (if different)', 'cush.addLayer': 'Add layer', 'cush.add': 'Add cushion', 'cush.noPrice': 'price missing',
    'cush.partial': 'Some layers have no density or price, so totals are a minimum. Set them in My Standards → Foam grades.',
    'cush.noLib': 'Your foam grades are empty. Add them once in My Standards and pick them here.', 'cush.manualFoam': 'Foam (manual grades)',

    /* hardware */
    'hw.none': 'No legs or hardware specified.', 'hw.item': 'Item', 'hw.spec': 'Spec', 'hw.finish': 'Finish', 'hw.qty': 'Qty', 'hw.add': 'Add item',

    /* cost */
    'cost.none': 'No cost lines yet.', 'cost.group': 'Group', 'cost.item': 'Item', 'cost.qty': 'Qty', 'cost.unit': 'Unit', 'cost.unitCost': 'Unit cost',
    'cost.wastePct': 'Wastage %', 'cost.materials': 'Materials (net)', 'cost.waste': 'Wastage', 'cost.overhead': 'Overhead', 'cost.total': 'Total cost',
    'cost.target': 'Price at target margin ({m})', 'cost.price': 'Selling price', 'cost.actual': 'Actual margin', 'cost.markup': 'markup',
    'cost.add': 'Add line', 'cost.fromFoam': 'Add foam from cushions', 'cost.noFoam': 'No foam volume in the cushions yet.', 'cost.foamAdded': 'Foam lines updated from cushions',
    'cost.overheadPct': 'Overhead %', 'cost.marginPct': 'Target margin %', 'cost.notes': 'Notes',
    'cost.stdHint': 'Empty wastage / overhead / margin use My Standards (shown as grey placeholder).',

    /* groups */
    'group.frame': 'Frame', 'group.foam': 'Foam', 'group.suspension': 'Suspension', 'group.fabric': 'Fabric', 'group.leather': 'Leather', 'group.hardware': 'Hardware & legs',
    'group.mechanism': 'Mechanism', 'group.consumable': 'Consumables', 'group.labour': 'Labour', 'group.packing': 'Packing', 'group.other': 'Other',

    /* revisions */
    'rev.why': 'Why this change? (optional)', 'rev.whyPh': 'e.g. prototype sat too deep, cut seat depth 3 cm',
    'rev.saved': 'Saved as revision R{no}', 'rev.noChange': 'No changes to save', 'rev.create': 'Created', 'rev.import': 'Imported', 'rev.duplicate': 'Duplicated',
    'rev.edit': 'Edited', 'rev.status': 'Status', 'rev.listChanged': '{f} updated ({a} → {b} items)', 'rev.dupFrom': 'Based on {code} R{rev}',
    'rev.importedCatalog': 'Imported from Lukman Morosa catalog. Check units of the dimensions.', 'rev.changes': 'Changes',

    /* checks */
    'chk.armBelowSeat': 'Arm height {arm} is not above seat height {seat}.',
    'chk.legAboveSeat': 'Leg height {leg} is not below seat height {seat}.',
    'chk.heightBelowSeat': 'Overall height {h} is not above seat height {seat}.',
    'chk.seatDeeper': 'Seat depth {seat} is not less than overall depth {overall}.',
    'chk.seatWider': 'Seat width {seat} is more than overall width {overall}.',
    'chk.armAboveTop': 'Arm height {arm} is above overall height {h}. Intended?',
    'chk.backAngle': 'Back angle {v}° is outside 90–135°. Check the measurement reference.',
    'chk.pitchForward': 'Seat pitch {v}° tips forward.',
    'chk.widthChain': 'Width does not add up: seat {seat} + 2 × arm {arm} = {calc}, overall is {overall}.',
    'chk.rakeDepth': 'At {angle}° the back face reaches {need} cm from the front, past the overall depth {overall}. Increase depth or reduce rake.',
    'chk.offStandard': '{field} {v} is {diff} from your {cat} standard ({std}).',
    'chk.outsideTypical': '{field} {v} is outside the typical {lo}–{hi}. Typical only, verify with your own standard.',
    'chk.reclinerNoMech': 'Recliner category but no mechanism specified.',
    'chk.costNoPrice': '{count} cost line(s) have quantity but no unit cost.',
    'chk.foamNoGrade': 'Some foam layers have no grade or density, so weight and cost are incomplete.',

    /* media */
    'media.addPhoto': 'Add photo', 'media.newSketch': 'New sketch', 'media.none': 'No photos or sketches yet.', 'media.photo': 'Photo', 'media.sketch': 'Sketch',
    'media.cover': 'Cover', 'media.caption': 'Caption', 'media.drawOver': 'Sketch over it', 'media.editSketch': 'Edit sketch', 'media.setCover': 'Set as cover',
    'media.delAsk': 'Delete this image?', 'media.added': 'Saved',

    /* sketch */
    'sk.title': 'Sketch', 'sk.pen': 'Pen', 'sk.line': 'Straight line', 'sk.marker': 'Marker', 'sk.eraser': 'Eraser', 'sk.undo': 'Undo', 'sk.redo': 'Redo',
    'sk.grid': 'Grid', 'sk.fade': 'Fade photo', 'sk.clear': 'Clear', 'sk.clearAsk': 'Clear the whole sketch?', 'sk.size': 'Size',

    /* compare */
    'cmp.title': 'Compare', 'cmp.pick': 'Choose a model', 'cmp.pickTwo': 'Choose two models', 'cmp.needTwo': 'You need at least two models.',
    'cmp.swap': 'Swap', 'cmp.onlyDiff': 'Differences only', 'cmp.field': 'Field', 'cmp.same': 'No differences.', 'cmp.derived': 'Calculated',
    'cmp.complete': 'Tech pack complete', 'cmp.cushions': 'Cushions', 'cmp.foamVol': 'Foam volume', 'cmp.foamKg': 'Foam weight', 'cmp.costTotal': 'Total cost',
    'cmp.target': 'Price at target margin', 'cmp.price': 'Selling price', 'cmp.margin': 'Actual margin', 'cmp.rev': 'Revision',

    /* notes */
    'notes.search': 'Search notes…', 'notes.empty': 'No notes yet', 'notes.emptyText': 'Write down what you know: lessons, supplier facts, references.',
    'notes.title': 'Title', 'notes.cat': 'Category', 'notes.tags': 'Tags', 'notes.tagsPh': 'comma separated', 'notes.model': 'Linked model', 'notes.pin': 'Pin to Dashboard',
    'notes.pinned': 'Pinned', 'notes.body': 'Note', 'notes.bodyPh': '# Heading\n- bullet\n**bold**', 'notes.saved': 'Note saved', 'notes.delAsk': 'Delete note “{name}”?',
    'notecat.frame': 'Frame', 'notecat.foam': 'Foam', 'notecat.suspension': 'Suspension', 'notecat.cover': 'Cover', 'notecat.comfort': 'Comfort',
    'notecat.mechanism': 'Mechanism', 'notecat.costing': 'Costing', 'notecat.supplier': 'Supplier', 'notecat.lesson': 'Lesson learned', 'notecat.idea': 'Idea',
    'notecat.reference': 'Reference', 'notecat.other': 'Other',

    /* calculators */
    'calc.foam': 'Foam', 'calc.foamDesc': 'Volume, weight and cost of foam pieces', 'calc.fabric': 'Fabric yield', 'calc.fabricDesc': 'Metres from panel sizes',
    'calc.price': 'Cost → price', 'calc.priceDesc': 'Margin, markup and price', 'calc.convert': 'Converter', 'calc.convertDesc': 'cm / inch, m² / sq ft, density',
    'calc.saved': 'Saved calculations', 'calc.noneSaved': 'None saved yet.', 'calc.save': 'Save calculation', 'calc.savedOk': 'Calculation saved', 'calc.delAsk': 'Delete this calculation?',
    'calc.piece': 'Piece', 'calc.addPiece': 'Add piece', 'calc.result': 'Result', 'calc.wastePct': 'Wastage %', 'calc.vol': 'Volume', 'calc.kg': 'Weight',
    'calc.costNet': 'Cost (net)', 'calc.costWaste': 'Cost incl. {w}% wastage', 'calc.fromModel': 'Take roll width and repeat from a model',
    'calc.rotate': 'Panels may rotate 90° (non-directional)', 'calc.fabricHint': 'Across = across the roll width. Along = along the roll length.',
    'calc.panel': 'Panel', 'calc.across': 'Across roll', 'calc.along': 'Along roll', 'calc.addPanel': 'Add panel', 'calc.needWidth': 'Enter the roll width.',
    'calc.metres': 'Metres incl. {w}% wastage', 'calc.raw': 'Metres (net)', 'calc.util': 'Fabric used', 'calc.pieces': 'Panels',
    'calc.unplaced': '{n} panel(s) are wider than the roll and were left out.', 'calc.estimate': 'Shelf-nesting estimate for costing. Your marker plan is the real number.',
    'calc.cost': 'Cost', 'calc.markupPct': 'Markup %', 'calc.checkPrice': 'Check a price', 'calc.totalCost': 'Cost incl. overhead',
    'calc.atMargin': 'Price at {m} margin', 'calc.atMarkup': 'Price at {m} markup', 'calc.priceGives': 'That price gives', 'calc.marginNote': 'Margin is on selling price. Markup is on cost.',

    /* standards */
    'std.intro': 'Your numbers. Every default and check in the app uses these. Saved as you type.', 'std.saved': 'Saved',
    'std.dims': 'Dimension standards', 'std.dimsText': 'Your standard per category. New models can start from these, and models that deviate are flagged.',
    'std.tolerance': 'Flag a deviation larger than', 'std.tolCm': 'Length tolerance', 'std.tolDeg': 'Angle tolerance',
    'std.costing': 'Costing', 'std.wastage': 'Wastage % per group', 'std.margins': 'Overhead & margin',
    'std.overheadHint': '% added on direct cost.', 'std.marginHint': '% gross margin on selling price.',
    'std.currency': 'Currency', 'std.usdRate': 'Exchange rate (RM per 1 USD)', 'std.usdHint': 'Your rate, update when it moves.', 'std.showUsd': 'Show USD beside RM',
    'std.foams': 'Foam grades', 'std.noFoams': 'No foam grades yet. Add the grades you use (density, hardness, price).', 'std.foam': 'Foam grade',
    'std.materials': 'Price list', 'std.noMaterials': 'No materials yet. Items here can be picked in any cost sheet.', 'std.material': 'Material / item',
    'std.categories': 'Categories', 'std.newCat': 'New category', 'std.name': 'Name', 'std.type': 'Type', 'std.hardness': 'Hardness', 'std.price': 'Price',
    'std.basis': 'Price per', 'std.perKg': 'kg', 'std.perM3': 'm³', 'std.supplier': 'Supplier',
    'std.delFoamAsk': 'Delete foam grade “{name}”? Cushions that use it will lose its density and price.', 'std.delMatAsk': 'Delete “{name}” from the price list?',
    'std.delCatAsk': 'Delete category “{c}”?', 'std.delCatUsed': '{n} model(s) use “{c}”. They keep it, but it leaves the list. Delete?',

    /* settings */
    'set.stdDesc': 'Dimensions, wastage, margins, foam grades, price list', 'set.whatsnew': 'What’s new', 'set.display': 'Display',
    'set.language': 'Language', 'set.theme': 'Theme', 'set.light': 'Light', 'set.dark': 'Dark', 'set.auto': 'Auto', 'set.textSize': 'Text size',
    'set.data': 'Your data', 'set.dataText': 'Everything is stored on this device only. Save a backup file regularly and keep it somewhere safe (Drive, email to yourself).',
    'set.export': 'Save backup', 'set.import': 'Restore backup', 'set.exported': 'Backup saved', 'set.lastBackup': 'Last backup', 'set.never': 'never',
    'set.remind': 'Remind me to back up every', 'set.days': '{n} days', 'set.off': 'Off',
    'set.csvModels': 'Models', 'set.csvCost': 'Cost lines', 'set.csvNotes': 'Notes',
    'set.catalog': 'Lukman Morosa catalog', 'set.catalogBtn': 'Import sofas from catalog', 'set.catalogDone': 'Imported {m} model(s) and {k} material(s) from the catalog',
    'set.catalogNothing': 'Nothing new to import.', 'set.catalogNone': 'No catalog data found on this device. Pick a catalog backup file instead?', 'set.pickFile': 'Pick file',
    'set.importAsk': 'Restore this backup ({m} models, {n} notes, {p} photos/sketches, saved {date})? It replaces all data in the app.',
    'set.importSafety': 'Your current data is saved to a backup file first.', 'set.imported': 'Restored {m} models and {n} notes', 'set.importFail': 'Restore failed, nothing was changed.',
    'set.about': 'About', 'set.version': 'Version', 'set.schema': 'Data schema', 'set.media': 'Photos & sketches', 'set.storage': 'Storage used',
    'set.persist': 'Protected from automatic clean-up', 'set.persistYes': 'Yes, the browser will keep this data', 'set.persistNo': 'Not yet. Install the app to the home screen, and keep backups',

    /* print */
    'print.photos': 'Include photo', 'print.cost': 'Include costing', 'print.history': 'Include revision history', 'print.techPack': 'Tech pack', 'print.printed': 'Printed',

    /* storage */
    'db.blocked': 'Close other Morosa Designer tabs to finish the update.', 'db.reload': 'A newer version is open in another tab. Reload this one.',
    'db.full': 'Device storage is full. Delete large photos or free up space.', 'db.fail': 'Storage could not be opened',
    'db.newer': 'This data was saved by a newer version of Morosa Designer. Update the app before editing.', 'db.migrated': 'Data upgraded from schema {a} to {b}. A safety copy was kept.',
    'backup.badFile': 'This is not a Morosa Designer backup file.', 'backup.newer': 'This backup is from a newer version. Update the app first.'
  }
});
