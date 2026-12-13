// Starting values for My Standards and Settings. Every figure here is a typical starting point
// to verify against your own factory standards; the My Standards page marks each one
// "typical — verify" until you confirm it.

export function defaultSettings() {
  return { lang: 'en', theme: 'auto', unit: 'cm', denom: 8, helpMode: false, tourDone: false, seenVersion: '', backupAt: '' };
}

export function defaultStandards() {
  return {
    // New-design starting dimensions (mm and degrees).
    dims: { seatHeight: 440, seatDepth: 560, seatPitch: 3, backAngle: 105, armHeight: 620, armWidth: 180, legHeight: 120, seatCushion: 140, backCushion: 160 },
    // Comfort ranges (min / max) used by the comfort checker in Stage 3.
    comfort: {
      seatHeightMin: 400, seatHeightMax: 480, seatDepthMin: 500, seatDepthMax: 600,
      backAngleMin: 100, backAngleMax: 112, seatPitchMin: 2, seatPitchMax: 6,
      armAboveSeatMin: 180, armAboveSeatMax: 250, backAboveSeatMin: 350, backAboveSeatMax: 550
    },
    // Overall sizes per sofa type: filled when you set them; empty means the built-in starting size.
    types: {},
    // Wastage (%) per material group.
    waste: { fabric: 10, leather: 20, foam: 8, timber: 15, ply: 12 },
    // Money. Prices are blank until you enter them: the app never invents a price.
    costs: {
      currency: 'RM', usdRate: '', labourHour: '', overhead: 15, margin: 35,
      minutes: { frame: 120, foam: 45, sewing: 150, upholstery: 180, finishing: 30 },
      prices: {}
    },
    verified: {}
  };
}

// Which standards show on the My Standards page, grouped, with their kind.
export const STANDARD_FIELDS = [
  { g: 'dims', items: [['dims.seatHeight', 'len'], ['dims.seatDepth', 'len'], ['dims.seatPitch', 'deg'], ['dims.backAngle', 'deg'], ['dims.armHeight', 'len'], ['dims.armWidth', 'len'], ['dims.legHeight', 'len'], ['dims.seatCushion', 'len'], ['dims.backCushion', 'len']] },
  { g: 'comfort', items: [['comfort.seatHeightMin', 'len'], ['comfort.seatHeightMax', 'len'], ['comfort.seatDepthMin', 'len'], ['comfort.seatDepthMax', 'len'], ['comfort.backAngleMin', 'deg'], ['comfort.backAngleMax', 'deg'], ['comfort.seatPitchMin', 'deg'], ['comfort.seatPitchMax', 'deg'], ['comfort.armAboveSeatMin', 'len'], ['comfort.armAboveSeatMax', 'len'], ['comfort.backAboveSeatMin', 'len'], ['comfort.backAboveSeatMax', 'len']] },
  { g: 'waste', items: [['waste.fabric', 'pct'], ['waste.leather', 'pct'], ['waste.foam', 'pct'], ['waste.timber', 'pct'], ['waste.ply', 'pct']] },
  { g: 'costs', items: [['costs.currency', 'text'], ['costs.usdRate', 'num'], ['costs.labourHour', 'num'], ['costs.overhead', 'pct'], ['costs.margin', 'pct'], ['costs.minutes.frame', 'num'], ['costs.minutes.foam', 'num'], ['costs.minutes.sewing', 'num'], ['costs.minutes.upholstery', 'num'], ['costs.minutes.finishing', 'num']] }
];
