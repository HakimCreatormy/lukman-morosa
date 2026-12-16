// Laluan bukit: the day as a road over the hills, from 4am to 4am. Each checklist item of the app is a checkpoint at its time: a flag when ticked, a red dot when its time has passed unmarked.
// The sky, the hills and the sun or moon follow the hour. Each morning a scheduled task copies the app's checklist and mission into data.json.
const M = Modifier, P = ColorProvider, { Medium, SemiBold, Bold, ExtraBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const ZONE = "Asia/Kuala_Lumpur", TURN = 4;
// The hour's look. top/low: the sky; back/front: the hills; road; lit: the road walked; flag; late; ink and soft on the sky; pill on the front hill.
const LOOK = {
  pagi: { name: "Pagi", top: ["#FFE9C7", "#3B2A1C"], low: ["#FFC9A3", "#5A3A28"], back: ["#EFA27C", "#6E4532"], front: ["#C9704F", "#4A2C20"], road: ["#FFF1DE", "#C9A88E"], lit: ["#2F5BE0", "#9DB6FF"], flag: ["#2F5BE0", "#9DB6FF"], late: ["#A3201A", "#FF9A8A"], ink: ["#3A1E08", "#FFF1E2"], soft: ["#5C3518", "#E3C9B4"], pill: ["#3A1E08", "#FFF1E2"], onPill: ["#FFF1DE", "#3A1E08"], body: ["#FFD27A", "#FFD27A"] },
  siang: { name: "Siang", top: ["#BFE0FF", "#16304F"], low: ["#E8F4FF", "#24476E"], back: ["#93CBA6", "#2F5E47"], front: ["#4F9A6E", "#1F4433"], road: ["#F6F1E2", "#B7B09A"], lit: ["#1F5FD1", "#9EC2FF"], flag: ["#1F5FD1", "#9EC2FF"], late: ["#A3201A", "#FF9A8A"], ink: ["#0E2440", "#EAF3FF"], soft: ["#2E4A6B", "#BCD0E6"], pill: ["#0E2440", "#EAF3FF"], onPill: ["#EAF3FF", "#0E2440"], body: ["#FFC93C", "#FFD966"] },
  senja: { name: "Senja", top: ["#FFB59A", "#3A1C2C"], low: ["#FFDCC8", "#5A2C3C"], back: ["#C7859A", "#5A3350"], front: ["#7E4A6E", "#33203A"], road: ["#FCE6D9", "#B994A6"], lit: ["#FFD15C", "#FFD15C"], flag: ["#FFD15C", "#FFD15C"], late: ["#FF6B5E", "#FF9A8A"], ink: ["#3A1608", "#FFE6DA"], soft: ["#62301C", "#E8C3B4"], pill: ["#3A1608", "#FFE6DA"], onPill: ["#FFE6DA", "#3A1608"], body: ["#FF8A4C", "#FF9F6B"] },
  malam: { name: "Malam", top: ["#15123A", "#0E0B26"], low: ["#3A2A6B", "#2A1F52"], back: ["#2E2760", "#221C4A"], front: ["#1C1840", "#141130"], road: ["#4C4388", "#3C3570"], lit: ["#FFC24D", "#FFC24D"], flag: ["#FFC24D", "#FFC24D"], late: ["#FF9A8A", "#FF9A8A"], ink: ["#FFFFFF", "#FFFFFF"], soft: ["#D6CCF5", "#CFC4F0"], pill: ["#FFC24D", "#FFC24D"], onPill: ["#1C1840", "#141130"], body: ["#F4EFD8", "#F4EFD8"] },
};
const lookAt = min => { const L = min < 720 ? LOOK.pagi : min < 1080 ? LOOK.siang : min < 1200 ? LOOK.senja : LOOK.malam; return Object.fromEntries(Object.entries(L).map(([k, v]) => [k, Array.isArray(v) ? P(v[0], v[1]) : v])); };
const CARD = { ground: P("#FFFFFF", "#1D1B24"), ink: P("#1F1A17", "#F3EFEA"), soft: P("#5E5650", "#C7BFB8"), line: P("#6E6660", "#A69E97"), tick: P("#2F5BE0", "#9DB6FF"), onTick: P("#FFFFFF", "#1D1B24"), late: P("#B3261E", "#FF9A8A") };
// The app's checklist as it stood when this widget was made; data.json replaces it each morning. Prayers take their time from JAKIM for Batu Caves.
const SAMPLE = [["p1", "Solat Subuh", "05:58"], ["h1", "Quran atau zikir pagi", "06:15"], ["h3", "Bersenam", "06:40"], ["w1", "Post content TikTok sofa", "10:00"], ["p2", "Solat Zohor", "13:12"], ["hmxnkq65z", "Stop caffeine lepas Zohor", "13:30"], ["p3", "Solat Asar", "16:34"], ["h5", "Buat baik atau contact family", "18:00"], ["p4", "Solat Maghrib", "19:09"], ["p5", "Solat Isyak", "20:23"], ["h2", "Belajar atau baca 15 minit", "21:00"], ["h4", "Tidur sebelum 2 pagi", "01:30"]].map(([id, name, time]) => ({ id, name, time }));

// DATES (start.js)
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const clockOf = now => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: ZONE, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value; return { day: dayAt(p.year, p.month, p.day), min: p.hour * 60 + p.minute }; };
const lifeDay = now => { const c = clockOf(now); return c.min < TURN * 60 ? { day: c.day - 1, min: c.min + 1440 } : c; };
const msOf = (day, min) => (day * 1440 + min - 480) * 60000;
const isoDay = day => { const p = partsOf(day); return p.year + "-" + String(p.month).padStart(2, "0") + "-" + String(p.n).padStart(2, "0"); };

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
const habitsOf = (day, base) => { const pr = prayersOf(day); return base.map(h => { const t = /^\d{1,2}:\d{2}$/.test(h.time ?? "") ? h.time.split(":").map(Number) : [12, 0], raw = pr[h.id] ?? t[0] * 60 + t[1], min = raw < TURN * 60 ? raw + 1440 : raw; return { ...h, min, ms: msOf(day, min) }; }).sort((x, y) => x.min - y.min); };

// SYSTEM
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const fit = (lo, hi) => ({ autoSize: TextAutoSize.StepBased({ minFontSize: lo, maxFontSize: hi }) });
const tick = (done, ring, fill, mark, says) => Box((done ? M.size(22).background(fill, CircleShape) : M.size(22).border(2, ring, CircleShape)).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center }, done ? Icon("check", M.size(14), { tint: mark, bold: true }) : null);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const sayTime = (min, h12) => { const h = Math.floor(min / 60) % 24, mm = String(min % 60).padStart(2, "0"); return h12 ? (h % 12 || 12) + ":" + mm + (h < 12 ? " pagi" : h < 19 ? " ptg" : " mlm") : h + ":" + mm; };

// THE SCENE, one Canvas as large as the widget: sun or moon, 2 hills, the road over the front hill with its checkpoints, the walker at now.
// roadY: the road's middle; hillY: where the back hill starts. The road runs from x0 to x1.
const roadAt = (x, W, roadY) => roadY + 5 * Math.sin(x / W * Math.PI * 2.4 + 0.6);
const scene = (L, W, H, hillY, roadY, x0, x1, list, done, min, says, sunRoom = 0, all = false) => Canvas(M.size(W, H).semantics({ contentDescription: says }), d => {
  const night = min >= 1200 || min < 300, f = Math.min(Math.max((min - TURN * 60) / 1440, 0), 1), xOf = m => x0 + Math.min(Math.max((m - TURN * 60) / 1440, 0), 1) * (x1 - x0);
  // the sun or moon: right of the words, higher at midday
  const arc = night ? ((min + 1440 - 1200) % 1440) / 600 : Math.min(Math.max((min - 360) / 840, 0), 1), sx = 24 + arc * (W - 48), sy = hillY + 4 - Math.sin(arc * Math.PI) * Math.max(0, Math.min(14, sunRoom - 12));
  if (sunRoom >= 18) { d.drawCircle({ color: L.body, radius: 10, center: Offset(sx, sy) }); if (night) d.drawCircle({ color: L.top, radius: 8, center: Offset(sx + 5, sy - 3) }); }
  const hill = (y0, amp, k, color) => { let p = "M0 " + H + " L0 " + y0; for (let i = 1; i <= 16; i++) { const x = W * i / 16; p += " L" + x.toFixed(1) + " " + (y0 - amp * Math.sin(i / 16 * Math.PI * k + 0.3)).toFixed(1); } d.drawPath({ path: Path(p + " L" + W + " " + H + " Z"), color }); };
  hill(hillY + 14, 12, 1.6, L.back);
  [0.18, 0.24, 0.63, 0.86].forEach((p, i) => { const x = W * p, y = hillY + 14 - 12 * Math.sin(p * Math.PI * 1.6 + 0.3) + 4, t = i % 2 ? 11 : 15; if (y - t > hillY - 6) d.drawPath({ path: Path("M" + x + " " + (y - t) + " L" + (x + 5) + " " + y + " L" + (x - 5) + " " + y + " Z"), color: L.front }); });
  hill(roadY + 3, 6, 2.4, L.front);
  const ex = x1, ey = roadAt(x1, W, roadY); d.drawLine({ color: L.ink, start: Offset(ex, ey), end: Offset(ex, ey - 16), strokeWidth: 2 }); d.drawPath({ path: Path("M" + ex + " " + (ey - 16) + " L" + (ex - 9) + " " + (ey - 12.5) + " L" + ex + " " + (ey - 9) + " Z"), color: all ? L.flag : L.late });
  const line = (a, b) => { let p = ""; for (let i = 0; i <= 20; i++) { const x = a + (b - a) * i / 20; p += (i ? " L" : "M") + x.toFixed(1) + " " + roadAt(x, W, roadY).toFixed(1); } return Path(p); };
  d.drawPath({ path: line(x0, x1), color: L.road, style: Stroke({ width: 7, cap: StrokeCap.Round }) });
  d.drawPath({ path: line(x0, xOf(min)), color: L.lit, style: Stroke({ width: 7, cap: StrokeCap.Round }) });
  list.forEach(h => { const x = xOf(h.min), y = roadAt(x, W, roadY), on = done.includes(h.id), late = !on && h.min <= min;
    if (on) { d.drawLine({ color: L.ink, start: Offset(x, y), end: Offset(x, y - 17), strokeWidth: 2 }); d.drawPath({ path: Path("M" + x + " " + (y - 17) + " L" + (x + 9) + " " + (y - 13.5) + " L" + x + " " + (y - 10) + " Z"), color: L.flag }); }
    else if (late) { d.drawCircle({ color: L.road, radius: 5.5, center: Offset(x, y) }); d.drawCircle({ color: L.late, radius: 4, center: Offset(x, y) }); }
    else { d.drawCircle({ color: L.front, radius: 3, center: Offset(x, y), style: Stroke({ width: 2 }) }); } });
  const wx = xOf(min), wy = roadAt(wx, W, roadY);
  d.drawCircle({ color: L.road, radius: 8, center: Offset(wx, wy) });
  d.drawCircle({ color: L.ink, radius: 6, center: Offset(wx, wy) });
  d.drawCircle({ color: L.road, radius: 2, center: Offset(wx, wy) });
});

widget = {
  initialState: { log: {}, undoTill: 0, feed: null },
  refreshMinutes: 180,
  async load(ctx) {
    const d = storage.get("data", null);
    if (!d || !Array.isArray(d.habits)) return;
    const habits = d.habits.filter(h => h && typeof h.id === "string" && typeof h.name === "string").slice(0, 30).map(h => ({ id: h.id, name: h.name, time: typeof h.time === "string" ? h.time : "12:00" }));
    const m = d.mission && typeof d.mission === "object" ? { name: String(d.mission.name ?? ""), cur: +d.mission.cur || 0, target: +d.mission.target || 0, unit: String(d.mission.unit ?? "") } : null;
    ctx.state.feed = habits.length ? { at: Date.parse(d.at) || ctx.now, habits, mission: m, day: typeof d.day === "string" ? d.day : "", done: Array.isArray(d.done) ? d.done.filter(x => typeof x === "string") : [] } : ctx.state.feed;
  },
  actions: {
    mark(ctx, a) {
      const s = ctx.state, { day } = lifeDay(ctx.now), k = String(day);
      if (a.day !== k) return;   // a picture of the day before
      const others = (s.log[k] ?? []).filter(id => id !== a.id);
      s.log[k] = a.value ? [...others, a.id] : others;
      if (!a.value) s.log["x" + k] = [...new Set([...(s.log["x" + k] ?? []), a.id])];   // an app tick that the person took back here
      s.log = Object.fromEntries(Object.entries(s.log).filter(([d]) => +d.replace("x", "") > day - 28));
      s.undoTill = a.value ? ctx.now + 60000 : 0;
    },
  },
  timeline(ctx) {
    const { day } = lifeDay(ctx.now), base = ctx.state.feed?.habits ?? SAMPLE, out = [ctx.state.undoTill + 1000];
    for (let i = 0; i <= 1; i++) { habitsOf(day + i, base).forEach(h => out.push(h.ms + 1000)); [300, 480, 720, 900, 1080, 1200, 1380, 1440 + TURN * 60].forEach(m => out.push(msOf(day + i, m) + 1000)); }
    return [...new Set(out)].filter(t => t > ctx.now).sort((a, b) => a - b).slice(0, 16).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, h12 = ctx.units.hours === 12, fs = Math.min(ctx.fontScale, 1.3);
    const { day, min } = lifeDay(ctx.now), k = String(day), feed = ctx.state.feed, list = habitsOf(day, feed?.habits ?? SAMPLE), L = lookAt(min);
    const fromApp = feed && feed.day === isoDay(day) ? feed.done.filter(id => !(ctx.state.log["x" + k] ?? []).includes(id)) : [];
    const done = [...new Set([...fromApp, ...(ctx.state.log[k] ?? [])])].filter(id => list.some(h => h.id === id)), n = done.length;
    // In front: the latest checkpoint whose time has come and is not ticked, else the next within 4 hours. Just after a tick, or with nothing near: undo the last tick.
    const open = list.filter(h => !done.includes(h.id)), late = open.filter(h => h.min <= min).pop(), soon = open.find(h => h.min > min && h.min - min <= 240);
    const mine = ctx.state.log[k] ?? [], last = list.find(h => h.id === mine[mine.length - 1]), undoes = !!last && (ctx.now < ctx.state.undoTill || !(late ?? soon)), front = late ?? soon ?? open[0], all = !front;
    const old = feed?.at && ctx.now - feed.at > 48 * 3600000 ? Math.floor((ctx.now - feed.at) / DAY) : 0;   // the morning copy from the app has missed 2 runs
    const title = all ? "Sampai puncak" : front.name, head = (old ? "Sync " + old + " hari lepas" : L.name) + " · " + n + "/" + list.length, says = "Laluan hari ni, " + n + " dari " + list.length + " checkpoint siap";
    const when = (size, color, two) => { if (all) return say("Semua " + list.length + " siap", size, Medium, color, M, fit(11, size));
      if (front === late) return two ? Column(say("Belum mark", size, Medium, color), say(sayTime(front.min, h12), size, Medium, color)) : say("Belum mark · " + sayTime(front.min, h12), size, Medium, color);
      const chrono = Row({ verticalAlignment: middle }, say((two ? "" : sayTime(front.min, h12) + " · ") + "lagi ", size, Medium, color), Chronometer({ base: front.ms, countDown: true, color, fontSize: size, fontWeight: Medium }));
      return two ? Column(say(sayTime(front.min, h12), size, Medium, color), chrono) : chrono; };
    const pill = (m, roomy, ink = L.pill, on = L.onPill) => { const undo = undoes || all, h = undo ? (last ?? list[0]) : front, can = !undo || !!last;
      return Button(m.height(44), { onClick: can ? action("mark", { id: h.id, value: !undo, day: k }) : null, enabled: can, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: ink, contentColor: on }), contentPadding: PaddingValues({ start: roomy ? 12 : 8, end: roomy ? 16 : 8 }) },
        Icon(undo ? "arrowBendUpLeft" : "check", M.size(20), { bold: true, contentDescription: roomy ? null : undo ? "Batal" : "Dah buat" }), roomy ? Spacer(M.width(6)) : null, roomy ? say(undo ? "Batal" : "Dah buat", 15, SemiBold, on, M, fit(11, 15)) : null); };
    const disc = () => { const undo = undoes || all, h = undo ? (last ?? list[0]) : front, can = !undo || !!last;
      return FilledIconButton(M.size(44), { onClick: can ? action("mark", { id: h.id, value: !undo, day: k }) : null, enabled: can, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: L.pill, contentColor: L.onPill }) }, Icon(undo ? "arrowBendUpLeft" : "check", M.size(20), { bold: true, contentDescription: undo ? "Batal " + h.name : "Dah buat" })); };
    const row = (h, part, thin, size = 15, narrow = thin) => { const on = done.includes(h.id), lit = h === front && !on, isLate = !on && h.min <= min;
      const name = say(h.name, thin ? 13 : size, lit ? Bold : SemiBold, on ? CARD.soft : CARD.ink, M.weight(1), { maxLines: thin ? 6 : narrow ? 3 : 2 }), time = say(sayTime(h.min, h12), 13, Medium, isLate ? CARD.late : CARD.soft, M, { fontFeatureSettings: "tnum" });
      return Row(M.fillMaxWidth().fillParentMaxHeight(part).toggleable(on, action("mark", { id: h.id, value: !on, day: k })), { verticalAlignment: middle, horizontalArrangement: gap(thin ? 6 : 12) },
        tick(on, isLate ? CARD.late : CARD.line, CARD.tick, CARD.onTick, on ? "Dah" : "Belum"), narrow ? name : [name, time]); };
    const card = (m, rows, ...more) => Surface({ color: CARD.ground, contentColor: CARD.ink, shape: WidgetCornerShape, modifier: m }, Column(M.fillMaxSize().padding({ horizontal: 10, top: 8, bottom: 10 }), ...more.slice(0, 1), rows, ...more.slice(1)));
    const lazy = (room, pitch, thin, size, narrow) => { const c = fits(room, pitch, ctx); return LazyColumn(M.weight(1).fillMaxWidth(), items(list, { key: h => h.id }, h => row(h, 1 / Math.min(c, list.length), thin, size, narrow))); };
    const root = (layer, ...words) => Surface({ color: Brush.verticalGradient([L.top, L.low]), contentColor: L.ink }, Box(M.fillMaxSize(), layer, ...words));
    const E = W < 150 || H < 130 ? 16 : 20;
    if (H < 160) {   // a phone on its side: the words and the button on the sky alone
      return root(null, Row(M.fillMaxSize().padding({ horizontal: 16, vertical: 10 }), { horizontalArrangement: gap(12), verticalAlignment: middle },
        Column(M.weight(1), { verticalArrangement: gap(2) }, say(all ? head : sayTime(front.min, h12) + " · " + n + "/" + list.length, 13, Medium, L.soft, M, fit(11, 13)), say(title, 20, ExtraBold, L.ink, M, { maxLines: 2, ...fit(11, 20) })), pill(M.width(W < 340 ? 64 : 150), W >= 340))); }
    if (f === "small") {   // the next checkpoint, 1 line on its time, the button, the hills and road at the foot
      const low = H < 200, band = low ? 38 : Math.min(64, Math.max(50, H * 0.26)), roadY = H - 22, tiny = W < 150;
      const line = all ? say("Semua " + list.length + " siap", 13, Medium, L.soft, M, fit(11, 13)) : front === late ? say("Belum · " + sayTime(front.min, h12), 13, Medium, L.soft, M, fit(11, 13))
        : Row({ verticalAlignment: middle }, say("lagi ", 13, Medium, L.soft), Chronometer({ base: front.ms, countDown: true, color: L.soft, fontSize: 13, fontWeight: Medium }));
      return root(scene(L, W, H, H - band, roadY, 16, W - 16, list, done, min, says, 0, all),
        Column(M.fillMaxSize().padding({ start: E, end: E, top: low ? 12 : E, bottom: band + 4 }), low ? null : say(head, 13, Medium, L.soft, M.height(18 * fs), fit(11, 13)),
          LazyColumn(M.weight(1).fillMaxWidth(), item({ key: "next" }, Column(M.fillMaxWidth().padding({ bottom: 8 }), { verticalArrangement: gap(2) }, say(title, 20, ExtraBold, L.ink, M, { maxLines: 3, ...fit(12, 20) }), line, Spacer(M.height(4)), pill(M.fillMaxWidth(), W >= 150))),
            items(list, { key: h => h.id }, h => { const on = done.includes(h.id);
              return Row(M.fillMaxWidth().heightIn({ min: 40 }).toggleable(on, action("mark", { id: h.id, value: !on, day: k })).padding({ vertical: 4 }), { verticalAlignment: middle, horizontalArrangement: gap(tiny ? 6 : 10) },
                tick(on, !on && h.min <= min ? L.late : L.ink, L.pill, L.onPill, on ? "Dah" : "Belum"), say(h.name, 13, SemiBold, L.ink, M.weight(1), { maxLines: 6 })); })))); }
    if (f === "wide") {   // the label, then the next checkpoint and every checkpoint below it in a list, the hills and road at the foot
      const band = Math.min(64, Math.max(50, H * 0.26)), roadY = H - 22, two = W < 200, tiny = W < 150;
      return root(scene(L, W, H, H - band, roadY, 16, W - 16, list, done, min, says, 0, all),
        Column(M.fillMaxSize().padding({ start: E, end: E, top: E, bottom: band + 2 }), say(head, 13, Medium, L.soft, M.height(18 * fs), fit(11, 13)),
          LazyColumn(M.weight(1).fillMaxWidth(), item({ key: "next" }, Row(M.fillMaxWidth().padding({ bottom: 8 }), { horizontalArrangement: gap(8), verticalAlignment: Alignment.Top }, Column(M.weight(1), say(title, 20, ExtraBold, L.ink, M, { maxLines: 3, ...fit(13, 20) }), when(13, L.soft, two)), disc())),
            items(list, { key: h => h.id }, h => { const on = done.includes(h.id);
              return Row(M.fillMaxWidth().heightIn({ min: 40 }).toggleable(on, action("mark", { id: h.id, value: !on, day: k })).padding({ vertical: 4 }), { verticalAlignment: middle, horizontalArrangement: gap(tiny ? 6 : 10) },
                tick(on, !on && h.min <= min ? L.late : L.ink, L.pill, L.onPill, on ? "Dah" : "Belum"), say(h.name, 13, SemiBold, L.ink, M.weight(1), { maxLines: 6 }), W >= 300 ? say(sayTime(h.min, h12), 13, Medium, !on && h.min <= min ? L.late : L.soft) : null); })))); }
    // Tall and large: the words on the sky, the sun or moon and the hills, then a card with each checkpoint to tick (and in large, the mission and the button)
    const narrow = W < 250, heroH = (narrow ? 48 : 36) * fs, whenH = (narrow ? 36 : 20) * fs, wordsEnd = E + 18 * fs + 8 + heroH + whenH, roadY = wordsEnd + 36, cardY = roadY + 16, thin = W < 160, pitch = thin ? 110 : narrow ? 62 : 44;
    const mission = H >= (f === "large" ? 400 : 480) && feed?.mission?.target > 0 ? feed.mission : null, button = false;
    return root(scene(L, W, H, roadY - 26, roadY, E, W - E, list, done, min, says, roadY - 26 - wordsEnd, all),
      Column(M.fillMaxSize().padding({ horizontal: E, top: E }), { verticalArrangement: gap(4) }, say(head, 15, Medium, L.soft, M.height(18 * fs), fit(11, 15)), Column(M.height(heroH + whenH), say(title, narrow ? 20 : 28, ExtraBold, L.ink, M, { maxLines: narrow ? 2 : 1, ...fit(13, narrow ? 20 : 28) }), when(13, L.soft, narrow))),
      Box(M.fillMaxSize().padding({ top: cardY, start: 8, end: 8, bottom: 8 }), card(M.fillMaxSize(), lazy(H - cardY - 26 - (button ? 52 : 0) - (mission ? (narrow ? 56 : 24) : 0), pitch, thin, 15, narrow),
        mission ? say(mission.name + " · " + mission.cur + "/" + mission.target + " " + mission.unit, 13, SemiBold, CARD.soft, M.padding({ bottom: 4 }), { maxLines: 3 }) : null,
        button ? Spacer(M.height(8)) : null, button ? pill(M.fillMaxWidth(), true, CARD.ink, CARD.ground) : null)));
  },
};
