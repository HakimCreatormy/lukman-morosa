/* =========================================================================
   Morosa Designer: DEFAULT DATA (edit freely, no logic here)

   Everything in this file is a STARTING POINT only.
   - `standards` is copied into "My Standards" the first time the app runs.
     After that, the values you set in the app (My Standards page) always win.
     Adding a new key here later is safe: it is merged in without touching
     anything you have already set.
   - Numbers are deliberately left empty (null). The app never presents a
     generic number as authoritative.
   - `typical` ranges are shown only as hints, always labelled
     "typical, verify with your own standard".
   - List items (materials, types…) are industry terms and stay in English.
   ========================================================================= */
window.MD_DATA = window.MD_DATA || {};

MD_DATA.statuses = ['concept', 'prototype', 'approved', 'discontinued'];

MD_DATA.standards = {
  categories: ['1-seater', '2-seater', '3-seater', '4-seater', 'L-shape', 'Corner', 'Modular', 'Chaise', 'Recliner', 'Sofa bed', 'Chair', 'Ottoman'],

  /* Your dimension standard per category, e.g. dims['3-seater'] = { seatH: 44, seatD: 56 }.
     Filled in from the My Standards page. Used to pre-fill new models and to flag deviations. */
  dims: {},
  tolerance: { cm: 2, deg: 2 },          // how far a model may deviate from your standard before it is flagged

  /* Wastage % per cost group. Empty = 0 until you set it. */
  wastage: { frame: null, foam: null, suspension: null, fabric: null, leather: null, hardware: null, mechanism: null, consumable: null, labour: null, packing: null, other: null },

  margin: { overhead: null, target: null },  // % of direct cost, % target gross margin on selling price

  currency: { showUsd: false, usdRate: null }, // RM per 1 USD

  /* Your foam grades. Example shape:
     { id, name: 'HR 35-140', type: 'HR (high resilience)', density: 35, hardness: '140 N', price: 0, basis: 'kg', supplier: '', notes: '' }  */
  foams: [],

  /* Your price list. Example shape:
     { id, name: 'Rubberwood 1x2', group: 'frame', unit: 'm', unitCost: 0, supplier: '', notes: '' } */
  materials: []
};

/* Hint ranges, shown next to a field only when you have not set your own standard.
   Keys are spec field keys (see spec-schema.js). Edit or delete as you like. */
MD_DATA.typical = {
  'dims.seatH': [38, 46],
  'dims.seatD': [50, 65],
  'dims.seatPitch': [2, 8],
  'dims.backAngle': [100, 115],
  'dims.armH': [55, 70]
};

/* Suggestion lists (free text is always allowed). */
MD_DATA.lists = {
  frameMaterials: ['Rubberwood', 'Meranti', 'Meranti Merah', 'Pine', 'Plywood', 'LVL', 'MDF', 'Particleboard', 'Steel', 'Aluminium', 'Solid wood + ply'],
  suspensionTypes: ['Sinuous (zig-zag) spring', 'Elastic webbing', 'Jute webbing', 'Pocket spring unit', 'Bonnell spring unit', 'Ply / board deck', 'Sinuous + webbing', 'Steel strap / mesh', 'None (foam on deck)'],
  coverTypes: ['Fabric', 'Velvet', 'Boucle', 'Microfibre', 'Leather (full grain)', 'Leather (top / corrected grain)', 'Leather + match (PU)', 'PU / PVC', 'Mixed'],
  directions: ['Up the roll', 'Railroaded', 'Non-directional'],
  mechanismTypes: ['None', 'Manual recliner', 'Power recliner', 'Power headrest', 'Ratchet headrest', 'Ratchet arm', 'Sofa-bed mechanism', 'Swivel', 'Rocker', 'Glider', 'Lift chair', 'Other'],
  foamTypes: ['PU (conventional)', 'HR (high resilience)', 'Memory (visco)', 'Latex', 'Rebonded', 'Fibre / polyester', 'Gel-infused', 'Other'],
  hardwareItems: ['Legs', 'Glides', 'Plinth', 'Sectional connector', 'Corner block', 'Back bracket', 'Zip', 'Velcro', 'Piping cord', 'Feet bolts / T-nuts', 'Seat lock'],
  cushionNames: ['Seat cushion', 'Back cushion', 'Arm pad', 'Seat platform', 'Back wrap', 'Headrest', 'Throw / scatter'],
  wraps: ['Dacron', 'Polyester fibre', 'Feather / fibre envelope', 'Non-woven'],
  units: ['m', 'm²', 'm³', 'kg', 'pc', 'set', 'sq ft', 'yd', 'hr', 'lot']
};

/* Cost groups. Order = order shown. Wastage % is set per group in My Standards. */
MD_DATA.costGroups = ['frame', 'foam', 'suspension', 'fabric', 'leather', 'hardware', 'mechanism', 'consumable', 'labour', 'packing', 'other'];

/* Knowledge note categories. */
MD_DATA.noteCats = ['frame', 'foam', 'suspension', 'cover', 'comfort', 'mechanism', 'costing', 'supplier', 'lesson', 'idea', 'reference', 'other'];
