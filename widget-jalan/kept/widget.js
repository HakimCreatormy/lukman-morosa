// Jalan Hari Ni: the day as a road from 4am to 4am. Each habit of the app's checklist is a stop at its time, a ticked stop is lit, the dark dot is now.
const M = Modifier, P = ColorProvider, { Medium, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
// The sky follows the time: pagi, siang, senja, malam. Each has its light and dark twin.
const SKY = {
  pagi: { name: "Pagi", ground: P("#FFE7C2", "#2A2014"), ink: P("#2B1D08", "#FFF1DC"), soft: P("#5E4A2C", "#D9C7AA"), muted: P("#6B5434", "#C2AF92"), track: P("#E6C48C", "#4A3B26"), accent: P("#2F5BE0", "#8FB0FF"), late: P("#B3261E", "#FF8A80") },
  siang: { name: "Siang", ground: P("#D8EBFF", "#14243A"), ink: P("#0E2440", "#EAF3FF"), soft: P("#34506F", "#B3C6DD"), muted: P("#3D5675", "#9DB2CC"), track: P("#A9C7E8", "#2B4260"), accent: P("#1F5FD1", "#8FB8FF"), late: P("#B3261E", "#FF8A80") },
  senja: { name: "Senja", ground: P("#FFD6C2", "#2E1A22"), ink: P("#3A1608", "#FFE6DA"), soft: P("#6E3C28", "#E0BBAB"), muted: P("#7A4430", "#CFA898"), track: P("#EDAA8C", "#4E2E38"), accent: P("#4B3BC4", "#B4A8FF"), late: P("#A3201A", "#FF9A8A") },
  malam: { name: "Malam", ground: P("#2A1B3D", "#1B1630"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#D3BFF0", "#C9BDE6"), muted: P("#BBA6DC", "#B3A6D6"), track: P("#4A3866", "#3A2F55"), accent: P("#FFC24D", "#FFC24D"), late: P("#FF9A8A", "#FF9A8A") },
};
const skyAt = min => (min < 720 ? SKY.pagi : min < 1080 ? SKY.siang : min < 1200 ? SKY.senja : SKY.malam);   // min from midnight, 1440+ after midnight
const ZONE = "Asia/Kuala_Lumpur", TURN = 4;
// The app's checklist. Prayers take their time from JAKIM (Batu Caves); the others keep the app's time.
const HABITS = [
  { id: "p1", name: "Solat Subuh" }, { id: "h1", name: "Zikir pagi", at: "06:15" }, { id: "h3", name: "Gerak badan", at: "06:40" },
  { id: "p2", name: "Solat Zohor" }, { id: "p3", name: "Solat Asar" }, { id: "h5", name: "Buat baik", at: "18:00" },
  { id: "p4", name: "Solat Maghrib" }, { id: "p5", name: "Solat Isyak" }, { id: "h2", name: "Belajar 15 min", at: "21:00" },
  { id: "h6", name: "Phone luar bilik", at: "01:15" }, { id: "h4", name: "Tidur < 2 pagi", at: "01:30" },
];

// DATES (start.js)
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const clockOf = now => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: ZONE, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value; return { day: dayAt(p.year, p.month, p.day), min: p.hour * 60 + p.minute }; };
const lifeDay = now => { const c = clockOf(now); return c.min < TURN * 60 ? { day: c.day - 1, min: c.min + 1440 } : c; };
const msOf = (day, min) => (day * 1440 + min - 480) * 60000;

// JAKIM method for Batu Caves, as in the app: Fajr and Isha 18°, Asr Shafi'i, the same minutes of ihtiyat
function prayersOf(day) {
  const lat = 3.2379, lng = 101.6840, tz = 8, r = Math.PI / 180, { year: y, month: m, n: d } = partsOf(day);
  const A = Math.floor((14 - m) / 12), Y = y + 4800 - A, Mo = m + 12 * A - 3;
  const jd = d + Math.floor((153 * Mo + 2) / 5) + 365 * Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045 - 0.5 - lng / 360;
  const sun = t => { const D = jd + t / 24 - 2451545, g = (357.529 + 0.98560028 * D) % 360, q = (280.459 + 0.98564736 * D) % 360, Lm = (q + 1.915 * Math.sin(g * r) + 0.020 * Math.sin(2 * g * r)) % 360, e = 23.439 - 0.00000036 * D;
    const RA = Math.atan2(Math.cos(e * r) * Math.sin(Lm * r), Math.cos(Lm * r)) / r / 15, dec = Math.asin(Math.sin(e * r) * Math.sin(Lm * r)); let eq = q / 15 - ((RA % 24) + 24) % 24; eq -= 24 * Math.round(eq / 24); return { dec, eq }; };
  const noon = t => 12 - sun(t).eq;
  const ha = (a, t) => { const s = sun(t); return Math.acos((-Math.sin(a * r) - Math.sin(s.dec) * Math.sin(lat * r)) / (Math.cos(s.dec) * Math.cos(lat * r))) / r / 15; };
  const asr = t => { const s = sun(t), alt = -Math.atan(1 / (1 + Math.tan(Math.abs(lat * r - s.dec)))) / r; return noon(t) + ha(alt, t); };
  const z = noon(12), off = tz - lng / 15, T = { p1: z - ha(18, 5), p2: z, p3: asr(15), p4: z + ha(0.833, 18), p5: z + ha(18, 20) }, add = { p1: 2, p2: 3, p3: 1, p4: 2, p5: 1 };
  return Object.fromEntries(Object.keys(T).map(id => [id, Math.ceil((T[id] + off) * 60) + add[id]]));
}
const habitsOf = day => { const pr = prayersOf(day); return HABITS.map(h => { const raw = h.at ? +h.at.slice(0, 2) * 60 + +h.at.slice(3) : pr[h.id], min = raw < TURN * 60 ? raw + 1440 : raw; return { ...h, min, ms: msOf(day, min) }; }).sort((x, y) => x.min - y.min); };

// SYSTEM
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const tick = (done, ring, fill, mark, says) => Box((done ? M.size(22).background(fill, CircleShape) : M.size(22).border(2, ring, CircleShape)).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center }, done ? Icon("check", M.size(14), { tint: mark, bold: true }) : null);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const sayTime = (min, h12) => { const h = Math.floor(min / 60) % 24, mm = String(min % 60).padStart(2, "0"); return h12 ? (h % 12 || 12) + ":" + mm + (h < 12 ? " pagi" : h < 19 ? " ptg" : " mlm") : h + ":" + mm; };
const sayLeft = m => (m < 60 ? m + " min" : Math.floor(m / 60) + " jam" + (m % 60 ? " " + (m % 60) + " min" : ""));

// The road: a track from 4am to 4am that the phone fills as the day goes, the stops at their place, a ticked stop filled
const road = (S, w, h, list, done, min, day, says) => { const th = Math.min(20, Math.max(12, Math.round(h / 4))), pad = 4, x = m => pad + Math.min(Math.max((m - TURN * 60) / 1440, 0), 1) * (w - 2 * pad);
  return Box(M.size(w, h).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center },
    LinearProgressIndicator(M.fillMaxWidth().height(th).clip(CircleShape), { during: [msOf(day, TURN * 60), msOf(day, TURN * 60 + 1440)], color: S.accent, trackColor: S.track }),
    Canvas(M.size(w, h), d => list.forEach(hb => { const on = done.includes(hb.id), late = !on && hb.min <= min, cx = x(hb.min), tall = th + 10;
      if (late) { d.drawCircle({ color: S.ground, radius: 6, center: Offset(cx, h / 2) }); d.drawCircle({ color: S.late, radius: 4.5, center: Offset(cx, h / 2) }); return; }
      const bw = on ? 6 : 3, bh = on ? tall + 6 : tall;   // ticked: a thick tall post; to come: a thin one; not marked: a red dot
      d.drawRoundRect({ color: S.ground, topLeft: Offset(cx - bw / 2 - 1.5, h / 2 - bh / 2 - 1), size: Size(bw + 3, bh + 2), cornerRadius: CornerRadius(bw / 2 + 1.5) });
      d.drawRoundRect({ color: on ? S.ink : S.muted, topLeft: Offset(cx - bw / 2, h / 2 - bh / 2), size: Size(bw, bh), cornerRadius: CornerRadius(bw / 2) }); }))); };

widget = {
  initialState: { log: {}, undoTill: 0 },
  refreshMinutes: 180,
  actions: {
    mark(ctx, a) {
      const s = ctx.state, { day } = lifeDay(ctx.now), k = String(day);
      if (a.day !== k) return;   // a picture of the day before
      const others = (s.log[k] ?? []).filter(id => id !== a.id && HABITS.some(h => h.id === id));
      s.log[k] = a.value ? [...others, a.id] : others;
      s.log = Object.fromEntries(Object.entries(s.log).filter(([d]) => +d > day - 28));
      s.undoTill = a.value ? ctx.now + 60000 : 0;
    },
  },
  timeline(ctx) {
    const { day } = lifeDay(ctx.now), out = [ctx.state.undoTill + 1000];
    for (let i = 0; i <= 2; i++) { habitsOf(day + i).forEach(h => out.push(h.ms + 1000)); [720, 1080, 1200, 1440 + TURN * 60].forEach(m => out.push(msOf(day + i, m) + 1000)); }
    return [...new Set(out)].filter(t => t > ctx.now).sort((a, b) => a - b).slice(0, 14).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), h12 = ctx.units.hours === 12;
    const { day, min } = lifeDay(ctx.now), k = String(day), list = habitsOf(day), done = (ctx.state.log[k] ?? []), n = list.filter(h => done.includes(h.id)).length, S = skyAt(min);
    // In front: the latest stop whose time has come and is not ticked, else the next within 4 hours. Just after a tick, or with nothing near: undo the last tick.
    const open = list.filter(h => !done.includes(h.id)), late = open.filter(h => h.min <= min).pop(), soon = open.find(h => h.min > min && h.min - min <= 240);
    const last = list.find(h => h.id === done[done.length - 1]), undoes = !!last && (ctx.now < ctx.state.undoTill || !(late ?? soon)), front = late ?? soon ?? open[0];
    const all = !front, title = all ? "Semua siap" : front.name;
    const when = (size, thin) => { const chrono = Chronometer({ base: front?.ms ?? 0, countDown: true, color: S.soft, fontSize: size, fontWeight: Medium });
      if (all || front === late) return say(all ? "Esok mula balik" : (thin ? "Belum mark" : "Belum mark · " + sayTime(front.min, h12)), size, Medium, all ? S.soft : S.late);
      return thin ? Column({ verticalArrangement: gap(2) }, say(sayTime(front.min, h12), size, Medium, S.soft), Row({ verticalAlignment: middle }, say("lagi ", size, Medium, S.soft), chrono))
        : Row({ verticalAlignment: middle }, say(sayTime(front.min, h12) + " · lagi ", size, Medium, S.soft), chrono); };
    const head = S.name + " · " + n + "/" + list.length, says = "Jalan hari ni, " + n + " dari " + list.length + " siap";
    const pill = (m, roomy, high = 44) => { const undo = undoes || all, h = undo ? last : front, words = undo ? "Batal" : "Dah buat";
      return Button(m.height(high), { onClick: action("mark", { id: h.id, value: !undo, day: k }), shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: undo ? S.track : S.ink, contentColor: undo ? S.ink : S.ground }), contentPadding: PaddingValues({ start: roomy ? 12 : 8, end: roomy ? 16 : 8 }) },
        Icon(undo ? "arrowBendUpLeft" : "check", M.size(20), { bold: true, contentDescription: roomy ? null : undo ? "Batal " + h.name : "Dah " + h.name }), roomy ? Spacer(M.width(6)) : null, roomy ? say(words, 15, SemiBold, undo ? S.ink : S.ground, M, { autoSize: TextAutoSize.StepBased({ minFontSize: 11, maxFontSize: 15 }) }) : null); };
    const ends = () => Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, say("4 pagi", 13, Medium, S.muted), say("4 pagi", 13, Medium, S.muted));
    const root = (m, ...parts) => Surface({ color: S.ground, contentColor: S.ink }, Column(M.fillMaxSize().padding(m), parts));
    if (H < 160) return root({ horizontal: 16, vertical: 12 }, Row(M.fillMaxSize(), { horizontalArrangement: gap(12), verticalAlignment: middle },
      Column(M.weight(1), { verticalArrangement: gap(2) }, say(all ? head : sayTime(front.min, h12) + " · " + n + "/" + list.length, 13, Medium, S.soft), say(title, 20, Bold, S.ink, M, { autoSize: TextAutoSize.StepBased({ minFontSize: 13, maxFontSize: 20 }) })),
      pill(M.width(W < 340 ? 64 : 150), W >= 340)));
    if (f === "small") { const roomy = H >= 190;
      const rh = Math.max(28, H - E - 12 - (16 + 4 + 24 + 8 + 8 + 40));
      return root({ horizontal: E, top: E, bottom: 12 }, say(head, 13, Medium, S.soft), Spacer(M.height(4)),
        say(title, 20, Bold, S.ink, M.height(26), { autoSize: TextAutoSize.StepBased({ minFontSize: 13, maxFontSize: 20 }) }), Spacer(M.height(6)),
        road(S, W - 2 * E, rh, list, done, min, day, says), Spacer(M.height(8)), pill(M.fillMaxWidth(), W >= 170, 40)); }
    if (f === "wide") { const pw = W >= 340 ? 140 : 64, rw = W - 2 * E - pw - 12, roomy = H >= 180;
      return root({ horizontal: E, top: E, bottom: 12 }, say(roomy ? head : sayTime(front?.min ?? 0, h12) + " · " + n + "/" + list.length, 15, Medium, S.soft), Spacer(M.height(4)),
        say(title, 28, Bold, S.ink, M, { autoSize: TextAutoSize.StepBased({ minFontSize: 15, maxFontSize: 28 }) }), roomy ? when(15) : null,
        Spacer(M.weight(1)), Row(M.fillMaxWidth(), { horizontalArrangement: gap(12), verticalAlignment: middle }, road(S, rw, 32, list, done, min, day, says), pill(M.width(pw), W >= 340))); }
    // Tall and large: the head, the road with its ends, then each stop as a row to tick
    const narrow = W < 250, thin = W < 170, pitch = thin ? 60 : 44;
    const row = (h, part) => { const on = done.includes(h.id), lit = h === front && !on, isLate = !on && h.min <= min;
      const name = say(h.name, narrow ? 13 : 15, SemiBold, lit ? S.ink : on ? S.soft : S.ink, M.weight(1), { maxLines: thin ? 3 : narrow ? 2 : 1 }), time = say(sayTime(h.min, h12), 13, Medium, isLate ? S.late : S.muted, M, { fontFeatureSettings: "tnum" });
      return Row(M.fillMaxWidth().fillParentMaxHeight(part).toggleable(on, action("mark", { id: h.id, value: !on, day: k })), { verticalAlignment: middle, horizontalArrangement: gap(narrow ? 8 : 12) },
        tick(on, isLate ? S.late : S.ink, S.accent, S.ground, on ? "Dah" : "Belum"),
        narrow ? name : [name, time]); };
    const top = thin ? 200 : 186, c = fits(H - top - 2 * E, pitch, ctx);
    return root({ horizontal: E, top: E, bottom: 12 },
      say(head, 15, Medium, S.soft), Spacer(M.height(4)), say(title, narrow ? 20 : 28, Bold, S.ink, M, { maxLines: narrow ? 2 : 1, autoSize: TextAutoSize.StepBased({ minFontSize: 13, maxFontSize: narrow ? 20 : 28 }) }),
      when(13, thin), Spacer(M.height(12)),
      road(S, W - 2 * E, 36, list, done, min, day, says), narrow ? null : ends(), Spacer(M.height(8)),
      LazyColumn(M.weight(1).fillMaxWidth(), items(list, { key: h => h.id }, h => row(h, 1 / Math.min(c, list.length)))), Spacer(M.height(8)), pill(M.fillMaxWidth(), W >= 170));
  },
};
