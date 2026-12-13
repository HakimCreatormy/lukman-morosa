/* =========================================================================
   Morosa Designer: MODEL SPEC SCHEMA (edit freely, no logic here)

   Defines the spec sections and fields of a model. The editor, read view,
   compare view, CSV export and print tech pack are all built from this list,
   so adding a field here adds it everywhere.

   Field: { k: 'path.in.model', type, unit?, list?, full? }
     type: 'text' | 'num' | 'area' (multi-line) | 'scale' (1 to 5) | 'category' | 'status'
     list: name of a suggestion list in defaults.js (MD_DATA.lists)
   Labels come from the language packs: key 'f.<k>' (e.g. 'f.dims.seatH').
   Optional help text: key 'h.<k>'.
   Sections with `custom: true` have their own editor in js/views/model.js.
   ========================================================================= */
window.MD_DATA = window.MD_DATA || {};

MD_DATA.spec = [
  { id: 'identity', icon: 'tag', fields: [
    { k: 'name', type: 'text' },
    { k: 'code', type: 'text' },
    { k: 'category', type: 'category' },
    { k: 'status', type: 'status' },
    { k: 'collection', type: 'text' },
    { k: 'brief', type: 'area', full: true }
  ] },
  { id: 'dims', icon: 'ruler', fields: [
    { k: 'dims.overallW', type: 'num', unit: 'cm' },
    { k: 'dims.overallD', type: 'num', unit: 'cm' },
    { k: 'dims.overallH', type: 'num', unit: 'cm' },
    { k: 'dims.seatH', type: 'num', unit: 'cm' },
    { k: 'dims.seatD', type: 'num', unit: 'cm' },
    { k: 'dims.seatW', type: 'num', unit: 'cm' },
    { k: 'dims.seatPitch', type: 'num', unit: '°' },
    { k: 'dims.backAngle', type: 'num', unit: '°' },
    { k: 'dims.backT', type: 'num', unit: 'cm' },
    { k: 'dims.armH', type: 'num', unit: 'cm' },
    { k: 'dims.armW', type: 'num', unit: 'cm' },
    { k: 'dims.legH', type: 'num', unit: 'cm' }
  ] },
  { id: 'frame', icon: 'frame', fields: [
    { k: 'frame.primary', type: 'text', list: 'frameMaterials' },
    { k: 'frame.secondary', type: 'text', list: 'frameMaterials' },
    { k: 'frame.ply', type: 'text' },
    { k: 'frame.moisture', type: 'num', unit: '%' },
    { k: 'frame.joinery', type: 'area', full: true },
    { k: 'frame.load', type: 'text' },
    { k: 'frame.notes', type: 'area', full: true }
  ] },
  { id: 'suspension', icon: 'spring', fields: [
    { k: 'suspension.seatType', type: 'text', list: 'suspensionTypes' },
    { k: 'suspension.seatSpec', type: 'text' },
    { k: 'suspension.backType', type: 'text', list: 'suspensionTypes' },
    { k: 'suspension.backSpec', type: 'text' },
    { k: 'suspension.notes', type: 'area', full: true }
  ] },
  { id: 'cushions', icon: 'cushion', custom: true, fields: [
    { k: 'foamNotes', type: 'area', full: true }
  ] },
  { id: 'cover', icon: 'fabric', fields: [
    { k: 'cover.type', type: 'text', list: 'coverTypes' },
    { k: 'cover.ref', type: 'text' },
    { k: 'cover.composition', type: 'text' },
    { k: 'cover.width', type: 'num', unit: 'cm' },
    { k: 'cover.repeatV', type: 'num', unit: 'cm' },
    { k: 'cover.repeatH', type: 'num', unit: 'cm' },
    { k: 'cover.direction', type: 'text', list: 'directions' },
    { k: 'cover.rubs', type: 'num', unit: 'rubs' },
    { k: 'cover.weight', type: 'num', unit: 'gsm' },
    { k: 'cover.usageM', type: 'num', unit: 'm' },
    { k: 'cover.usageSqft', type: 'num', unit: 'sq ft' },
    { k: 'cover.sewing', type: 'area', full: true },
    { k: 'cover.notes', type: 'area', full: true }
  ] },
  { id: 'hardware', icon: 'leg', custom: true, fields: [] },
  { id: 'mechanism', icon: 'mech', fields: [
    { k: 'mechanism.type', type: 'text', list: 'mechanismTypes' },
    { k: 'mechanism.brand', type: 'text' },
    { k: 'mechanism.spec', type: 'text' },
    { k: 'mechanism.notes', type: 'area', full: true }
  ] },
  { id: 'comfort', icon: 'heart', fields: [
    { k: 'comfort.seatFeel', type: 'scale' },
    { k: 'comfort.backFeel', type: 'scale' },
    { k: 'comfort.sink', type: 'text' },
    { k: 'comfort.notes', type: 'area', full: true }
  ] },
  { id: 'cost', icon: 'money', custom: true, fields: [] },
  { id: 'notes', icon: 'note', fields: [
    { k: 'notes', type: 'area', full: true }
  ] }
];

/* Fields that must be filled for a model to count as a complete tech pack.
   (cushions and photos/sketches are also required; see engine.completeness) */
MD_DATA.required = ['name', 'code', 'category', 'dims.overallW', 'dims.overallD', 'dims.overallH', 'dims.seatH', 'dims.seatD',
  'dims.seatW', 'dims.backAngle', 'dims.armH', 'dims.legH', 'frame.primary', 'suspension.seatType', 'cover.type'];
/* Categories without arms/back: these fields are not required for them. */
MD_DATA.noArmBack = /ottoman|bench|pouf/i;
