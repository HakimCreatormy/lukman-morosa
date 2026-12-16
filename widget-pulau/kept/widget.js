// Pulau Hidup: the 5 aspects of the app's chart as 5 towers on a 3D island, height by score, a flag on the weakest, the sky by the hour.
// Under it: the next checklist item with a countdown and its done button, the day's progress from 4am, every item with done and missed, the mission, a week of results.
// Each morning a scheduled task copies the scores, the checklist, what is ticked and the mission from the app into data.json. Ticks here stay in the widget.
const M = Modifier, { Normal, Medium, SemiBold, Bold, ExtraBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const ZONE = "Asia/Kuala_Lumpur", TURN = 4;
const INK = "#EEF1FF", SOFT = "#C9D0F2", GOLD = "#FFD59A", ON_GOLD = "#2A1A02", YES = "#4ADE80", ON_YES = "#06200F", NO = "#FF8A8A", ON_NO = "#2A0606";
const TRACK = Color(INK).copy({ alpha: 0.16 }), RING = Color(INK).copy({ alpha: 0.55 });
const COL = { Spiritual: "#8EA2FF", Mental: "#4ADE80", Physical: "#FACC15", Social: "#FB923C", "Action & Quitting": "#FF8A8A" };
// The sky by the hour: top and low of the ground, sun or moon, and whether stars show.
const SKY = [[720, "Pagi", "#34449E", "#0E1538", "#FFE2A8"], [1080, "Siang", "#2546B8", "#0E1A4A", "#FFF1B8"], [1200, "Senja", "#5A3696", "#160F38", "#FFB27A"], [1e9, "Malam", "#1E2A63", "#070A14", "#E6E9FF"]];
const SAMPLE_A = [["Spiritual", "Rohani", 1], ["Mental", "Mental", 2], ["Physical", "Fizikal", 2], ["Social", "Sosial", 1], ["Action & Quitting", "Buat & Tinggal", 6]].map(([key, name, score]) => ({ key, name, score }));
const SAMPLE_H = [["p1", "Solat Subuh", "05:58", "Spiritual"], ["h1", "Quran atau zikir pagi", "06:15", "Spiritual"], ["h3", "Bersenam", "06:40", "Physical"], ["w1", "Post content TikTok sofa", "10:00", "Social"], ["p2", "Solat Zohor", "13:12", "Spiritual"], ["hmxnkq65z", "Stop caffeine lepas Zohor", "13:30", "Physical"], ["p3", "Solat Asar", "16:34", "Spiritual"], ["h5", "Buat baik atau contact family", "18:00", "Social"], ["p4", "Solat Maghrib", "19:09", "Spiritual"], ["p5", "Solat Isyak", "20:23", "Spiritual"], ["h2", "Belajar atau baca 15 minit", "21:00", "Mental"], ["h4", "Tidur sebelum 2 pagi", "01:30", "Physical"]].map(([id, name, time, aspect]) => ({ id, name, time, aspect }));

// DATES (start.js)
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const clockOf = now => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: ZONE, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value; return { day: dayAt(p.year, p.month, p.day), min: p.hour * 60 + p.minute }; };
const lifeDay = now => { const c = clockOf(now); return c.min < TURN * 60 ? { day: c.day - 1, min: c.min + 1440 } : c; };
const msOf = (day, min) => (day * 1440 + min - 480) * 60000;
const isoDay = day => { const p = partsOf(day); return p.year + "-" + String(p.month).padStart(2, "0") + "-" + String(p.n).padStart(2, "0"); };
const sayDay = (day, options = { weekday: "narrow" }) => formatOf("ms-MY", { ...options, timeZone: "UTC" }).format(new Date(day * DAY));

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
const sayTime = (min, h12) => { const h = Math.floor(min / 60) % 24, mm = String(min % 60).padStart(2, "0"); return h12 ? (h % 12 || 12) + ":" + mm + (h < 12 ? " pagi" : h < 19 ? " ptg" : " mlm") : h + ":" + mm; };
const text = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const num = v => (typeof v === "number" && isFinite(v) ? v : -1);
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))).toString(16).padStart(2, "0"); return "#" + c(16) + c(8) + c(0); };

// THE ISLAND, in a viewport of 200 x 112: a floating isometric slab with 5 towers, far ones first, a flag on the weakest, the sun or moon on its arc, 2 clouds that drift with the hour.
const poly = (d, pts, color) => d.drawPath({ path: Path("M" + pts.map(p => p.join(" ")).join(" L") + " Z"), color });
const SPOTS = [[58, 58], [88, 46], [118, 56], [146, 66], [100, 76]];
function island(m, aspects, weak, min, sky) {
  return Canvas(m, { viewport: [200, 112] }, d => {
    const t = Math.min(1, Math.max(0, (min - 360) / 780)), night = min >= 1170 || min < 360, sx = 22 + 156 * (night ? ((min + 1440 - 1170) % 1440) / 630 : t), sy = 26 - Math.sin(Math.PI * Math.min(1, sx / 200)) * 16;
    if (night) [[18, 10], [44, 22], [160, 12], [186, 28], [132, 6], [70, 8]].forEach(([x, y]) => d.drawCircle({ color: "#FFFFFF", radius: 0.9, center: Offset(x, y), alpha: 0.7 }));
    d.drawCircle({ color: shade(sky[2], 1.45), radius: 9.5, center: Offset(sx, sy) });
    d.drawCircle({ color: sky[4], radius: 6, center: Offset(sx, sy) });
    const cx = 30 + ((Math.floor(min / 60) * 23) % 110);
    const cloud = shade(sky[2], 1.3);
    [[cx, 30], [(cx + 70) % 150 + 25, 20]].forEach(([x, y]) => { if (Math.abs(x - sx) < 26 && Math.abs(y - sy) < 14) return; d.drawOval({ color: cloud, topLeft: Offset(x - 13, y - 4), size: Size(26, 8) }); d.drawOval({ color: cloud, topLeft: Offset(x - 6, y - 7), size: Size(13, 8) }); });
    d.drawOval({ color: "#000000", topLeft: Offset(26, 98), size: Size(148, 10), alpha: 0.3 });
    // the slab: grass on top, earth on its 2 sides, a lighter rim
    poly(d, [[16, 64], [100, 92], [100, 104], [16, 76]], "#5B3B28"); poly(d, [[184, 64], [100, 92], [100, 104], [184, 76]], "#7A5236");
    poly(d, [[100, 36], [184, 64], [100, 92], [16, 64]], "#3F8F5F"); poly(d, [[100, 40], [176, 64], [100, 88], [24, 64]], "#58B07A");
    // the towers, back to front
    const order = aspects.map((a, i) => [a, SPOTS[i] ?? SPOTS[4]]).sort((x, y) => x[1][1] - y[1][1]);
    for (const [a, [x, y]] of order) { const c = COL[a.key] ?? GOLD, w = 8, h = 5 + Math.max(0, a.score) * 4.4, faded = a.score < 0;
      poly(d, [[x - w, y], [x, y + w / 2], [x, y + w / 2 - h], [x - w, y - h]], shade(c, faded ? 0.3 : 0.55));
      poly(d, [[x, y + w / 2], [x + w, y], [x + w, y - h], [x, y + w / 2 - h]], shade(c, faded ? 0.4 : 0.78));
      poly(d, [[x - w, y - h], [x, y - h - w / 2], [x + w, y - h], [x, y - h + w / 2]], faded ? shade(c, 0.5) : shade(c, 1.12));
      if (a === weak) { const top = y - h - w / 2 - 2; d.drawLine({ color: INK, start: Offset(x, top), end: Offset(x, top - 16), strokeWidth: 1.6 }); poly(d, [[x, top - 16], [x + 11, top - 12.5], [x, top - 9]], GOLD); } }
  });
}

widget = {
  initialState: { feed: null, log: {}, undo: null }, refreshMinutes: 180,
  async load(ctx) {
    const d = storage.get("data", null);
    if (!d || typeof d !== "object") { ctx.state.feed = null; return; }
    const at = typeof d.at === "string" ? Date.parse(d.at) : NaN, m = d.mission && typeof d.mission === "object" ? d.mission : {};
    ctx.state.feed = {
      at: isNaN(at) ? 0 : at, day: text(d.day, 10),
      aspects: (Array.isArray(d.aspects) ? d.aspects : []).filter(a => a && text(a.name, 20)).slice(0, 5).map(a => ({ key: text(a.key, 20), name: text(a.name, 20), score: Math.min(10, Math.round(num(a.score))) })),
      habits: (Array.isArray(d.habits) ? d.habits : []).filter(h => h && text(h.id, 12) && text(h.name, 30)).slice(0, 20).map(h => ({ id: text(h.id, 12), name: text(h.name, 30), time: text(h.time, 5), aspect: text(h.aspect, 20) })),
      done: (Array.isArray(d.done) ? d.done : []).filter(x => typeof x === "string").slice(0, 20),
      mission: { name: text(m.name, 24), cur: Math.max(0, num(m.cur)), target: Math.max(0, num(m.target)), unit: text(m.unit, 6) },
    };
  },
  actions: {
    // mark: value 1 done, -1 missed, 0 clear. Each day keeps its own marks, 14 days at most.
    mark(ctx, a) { const k = String(a.day), log = ctx.state.log, day = { ...(log[k] ?? {}) };
      day[a.id] = a.value; log[k] = day; ctx.state.undo = a.value ? { id: a.id, day: k, till: Date.now() + 60000 } : null;
      Object.keys(log).map(Number).sort((x, y) => y - x).slice(14).forEach(n => delete log[n]); },
  },
  // The sky, sun and clouds move with the hour, the next item changes at each item's time: a picture at each of them, and at the 4am turn.
  timeline(ctx) {
    const { day } = lifeDay(ctx.now), base = ctx.state.feed?.habits?.length ? ctx.state.feed.habits : SAMPLE_H, out = [];
    for (let i = 0; i <= 1; i++) { habitsOf(day + i, base).forEach(h => out.push(h.ms + 60000)); [720, 1080, 1170, 1200, 1440 + TURN * 60].forEach(m => out.push(msOf(day + i, m) + 1000)); }
    if (ctx.state.undo) out.push(ctx.state.undo.till + 1000);
    return [...new Set(out)].filter(t => t > ctx.now).sort((a, b) => a - b).slice(0, 10).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, h12 = ctx.units.hours === 12, fs = Math.min(ctx.fontScale, 1.3), E = W < 150 || H < 130 ? 16 : 20;
    const { day, min } = lifeDay(ctx.now), k = String(day), feed = ctx.state.feed, sky = SKY.find(s => min < s[0]);
    const aspects = feed ? feed.aspects : SAMPLE_A, list = habitsOf(day, feed?.habits?.length ? feed.habits : SAMPLE_H);
    const fromApp = feed && feed.day === isoDay(day) ? feed.done : [], mine = ctx.state.log[k] ?? {}, old = feed?.at && ctx.now - feed.at > 48 * 3600000 ? Math.floor((ctx.now - feed.at) / DAY) : 0;
    const stateOf = h => mine[h.id] ?? (fromApp.includes(h.id) ? 1 : 0), n = list.filter(h => stateOf(h) === 1).length;
    const scored = aspects.filter(a => a.score >= 0), low = Math.min(...scored.map(a => a.score)), weak = scored.find(a => a.score === low) ?? null;
    const open = list.filter(h => !stateOf(h)), next = open.find(h => h.min > min) ?? open[open.length - 1], u = ctx.state.undo, undo = u && u.day === k && ctx.now < u.till ? list.find(h => h.id === u.id) : null;
    const m = feed ? feed.mission : { name: "Zikir harian sampai Raya", cur: 2, target: 85, unit: "hari" }, hasM = m.name && m.target > 0;
    const head = (old ? "Sync " + old + " hari lepas" : sky[1]) + " · " + n + "/" + list.length + " siap", hero = weak ? weak.name + " " + weak.score + "/10" : "Belum ada markah";
    // The next item: its name, and its time with a countdown while it is still to come.
    const when = (size, two) => { if (!next) return say("Semua dah tanda", size, Medium, SOFT, M, { maxLines: 2 });
      if (next.min <= min) return say("Belum tanda · " + sayTime(next.min, h12), size, Medium, NO, M, { maxLines: 3 });
      const c = Row({ verticalAlignment: middle }, say("lagi ", size, Medium, SOFT), Chronometer({ base: next.ms, countDown: true, color: SOFT, fontSize: size, fontWeight: Medium }));
      return two ? Column(say(sayTime(next.min, h12), size, Medium, SOFT), c) : Row({ verticalAlignment: middle }, say(sayTime(next.min, h12) + " · ", size, Medium, SOFT), c); };
    // The main button: done for the next item; just after a tick, or with all marked, undo of the last.
    const main = (mm, roomy, high = 40) => { const h = undo ?? (next ? null : list.find(x => x.id === u?.id)), can = !!(undo || next || h), back = !!(undo || !next);
      return Button((roomy ? mm.width(128) : mm).height(high), { onClick: can ? action("mark", { id: (back ? h : next)?.id ?? "", value: back ? 0 : 1, day }) : null, enabled: can, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: GOLD, contentColor: ON_GOLD }), contentPadding: PaddingValues({ horizontal: roomy ? 14 : 8 }) },
        Icon(back ? "arrowBendUpLeft" : "check", M.size(20), { bold: true, contentDescription: roomy ? null : back ? "Batal" : "Dah buat" }), roomy ? say(back ? "Batal" : "Dah buat", 15, Bold, ON_GOLD, M.padding({ start: 6 }), fit(11, 15)) : null); };
    // A tracker row: name and time, then a done and a missed button. A filled button is the mark; tap it again to clear.
    const btn = (h, v, s) => { const on = s === v, fill = v === 1 ? YES : NO, ink = v === 1 ? ON_YES : ON_NO;
      return Box(M.size(36).clip(CircleShape).background(on ? fill : Color("#000000").copy({ alpha: 0.18 })).border(on ? 0 : 1.5, on ? fill : RING, CircleShape).clickable(action("mark", { id: h.id, value: on ? 0 : v, day })).semantics({ contentDescription: (v === 1 ? "Dah buat, " : "Tak buat, ") + h.name + (on ? ", ditanda" : "") }), { contentAlignment: Alignment.Center },
        Icon(v === 1 ? (on ? "check" : "circle") : "x", M.size(18), { tint: on ? ink : SOFT, bold: true })); };
    const narrow = (f === "wide" ? W * 0.56 : W) < 230;
    const row = h => { const s = stateOf(h), late = !s && h.min <= min, c = s === 1 ? YES : s === -1 ? NO : late ? NO : SOFT, word = s === 1 ? "Dah" : s === -1 ? "Tak" : late ? "Lewat" : "";
      if (narrow) return Column(M.fillMaxWidth().padding({ vertical: 8 }), say(h.name, 13, h === next ? Bold : Medium, INK, M, { maxLines: 4 }), say((word ? word + " · " : "") + sayTime(h.min, h12), 13, Medium, c, M, { maxLines: 3 }),
        Row(M.padding({ top: 4 }), { horizontalArrangement: gap(12) }, btn(h, 1, s), btn(h, -1, s)));
      return Row(M.fillMaxWidth().heightIn({ min: 48 }).padding({ vertical: f === "large" ? 5 : 12 }), { verticalAlignment: middle, horizontalArrangement: gap(8) },
        Column(M.weight(1), say(h.name, 15, h === next ? Bold : Medium, INK, M, { maxLines: 4 }), say((word ? word + " · " : "") + sayTime(h.min, h12), 13, Medium, c, M, { maxLines: 2 })), btn(h, 1, s), btn(h, -1, s)); };
    const rows = () => items(list, { key: h => h.id }, row);
    const progress = mm => LinearProgressIndicator(mm.fillMaxWidth().height(8).clip(CircleShape), { during: [msOf(day, TURN * 60), msOf(day, 1440 + TURN * 60)], color: GOLD, trackColor: TRACK });
    const misi = () => hasM ? Column(M.fillMaxWidth().padding({ top: 6 }), Row({ verticalAlignment: middle }, say("Misi: " + m.name, 13, Medium, SOFT, M.weight(1), { maxLines: 4 }), say(m.cur + "/" + m.target, 13, Bold, GOLD, M.padding({ start: 8 }))),
      LinearProgressIndicator(M.padding({ top: 4 }).fillMaxWidth().height(6).clip(CircleShape), { progress: Math.min(1, m.cur / m.target), color: GOLD, trackColor: TRACK })) : null;
    // A week: 7 days, each a bar of the share done, today lit.
    const week = () => Row(M.fillMaxWidth().height(52), { horizontalArrangement: gap(6), verticalAlignment: Alignment.Bottom }, Array.from({ length: 7 }, (_, i) => { const dd = day - 6 + i, lg = ctx.state.log[dd] ?? {}, done = i === 6 ? n : Object.values(lg).filter(v => v === 1).length, share = Math.min(1, done / Math.max(1, list.length));
      return Column(M.weight(1), { horizontalAlignment: Alignment.CenterHorizontally }, Box(M.fillMaxWidth().height(Math.max(6, share * 30)).background(i === 6 ? GOLD : share ? YES : TRACK, RoundedCornerShape(4))), say(sayDay(dd), 13, i === 6 ? Bold : Medium, i === 6 ? GOLD : SOFT, M.padding({ top: 2 }))); }));
    const root = (...kids) => Surface({ color: Brush.verticalGradient([sky[2], sky[3]]), contentColor: INK }, ...kids);
    const tint = weak ? COL[weak.key] ?? GOLD : GOLD, says = "Pulau 5 aspek. " + aspects.map(a => a.name + " " + (a.score >= 0 ? a.score : "belum")).join(", ");
    const isle = mm => Box(mm.semantics({ contentDescription: says }), island(M.fillMaxSize(), aspects, weak, min, sky));
    const quest = (z, two) => Column(say(next ? next.name : "Hari ni dah lengkap", z, ExtraBold, INK, M, { maxLines: 2, ...fit(13, z) }), when(13, two));
    if (H < 160) return root(Row(M.fillMaxSize().padding({ horizontal: 16, vertical: 10 }), { horizontalArrangement: gap(12), verticalAlignment: middle },
      isle(M.width(Math.min(120, W * 0.3)).fillMaxHeight()), Column(M.weight(1), say(head.replace(" siap", ""), 13, Medium, SOFT, M, fit(10, 13)), say(next ? next.name : "Hari ni dah lengkap", 17, ExtraBold, INK, M, { maxLines: 2, ...fit(11, 17) })), main(M.width(W < 340 ? 56 : 130), W >= 340)));
    if (f === "small") return root(Column(M.fillMaxSize().padding({ horizontal: E, top: 12, bottom: 12 }),
      say(hero, 15, Bold, tint, M.height(20 * fs), fit(11, 15)),
      LazyColumn(M.weight(1).fillMaxWidth(), item({ key: "isle" }, isle(M.fillMaxWidth().height(Math.min(84, W * 0.56)))), item({ key: "q" }, Column(M.padding({ vertical: 6 }), say(head, 13, Medium, SOFT, M, { maxLines: 2 }), quest(17, true))), rows(), item({ key: "m" }, misi())),
      main(M.fillMaxWidth().padding({ top: 6 }), W >= 150)));
    if (f === "wide") return root(Row(M.fillMaxSize().padding({ start: 12, end: E, top: E - 4, bottom: 12 }), { horizontalArrangement: gap(12) },
      Column(M.weight(0.44).fillMaxHeight(), say(hero, 15, Bold, tint, M.padding({ start: 8 }), fit(11, 15)), isle(M.weight(1).fillMaxWidth()), progress(M.padding({ horizontal: 8 }))),
      Column(M.weight(0.56).fillMaxHeight(), say(head, 13, Medium, SOFT, M, fit(10, 13)), LazyColumn(M.weight(1).fillMaxWidth(), item({ key: "q" }, Column(M.padding({ bottom: 6 }), quest(17, narrow))), rows(), item({ key: "m" }, misi())), main(M.fillMaxWidth().padding({ top: 6 }), true))));
    // Tall and large: the label and the weakest aspect, the island, the quest beside its button, the day's progress, the tracker, the mission; in a high large cell the week.
    // In a narrow tall cell the island is lower and the rows' own buttons take the place of the main one.
    const roomy = W >= 300, isleH = roomy ? Math.min(f === "large" ? 180 : 150, Math.max(64, (H - 200) * 0.45)) : 64, high = f === "large" && H >= 480, two = W < 330, qH = (roomy ? 20 * 1.25 * 2 + (two ? 36 : 18) : 17 * 1.25 * 2 + 36) * fs;
    return root(Column(M.fillMaxSize().padding({ horizontal: E, top: E - 4, bottom: 12 }),
      roomy ? Row({ verticalAlignment: middle }, say(head, 13, Medium, SOFT, M.weight(1), fit(10, 13)), say(hero, 15, Bold, tint, M.padding({ start: 8 }), fit(11, 15))) : [say(hero, 15, Bold, tint, M, fit(11, 15)), say(head, 13, Medium, SOFT, M, { maxLines: 2 })],
      isle(M.fillMaxWidth().height(isleH)),
      roomy ? Row(M.fillMaxWidth().height(qH), { verticalAlignment: middle, horizontalArrangement: gap(12) }, Column(M.weight(1), quest(20, two)), main(M, true, f === "large" ? 44 : 40)) : null,
      progress(M.padding({ top: 6 })),
      LazyColumn(M.weight(1).fillMaxWidth().padding({ top: 4 }), roomy ? null : item({ key: "q" }, Column(M.padding({ vertical: 6 }), quest(17, true))), rows(), high ? null : item({ key: "m" }, misi())),
      high ? [misi(), Spacer(M.height(8)), week()] : null, !roomy && f === "large" ? main(M.fillMaxWidth().padding({ top: 6 }), true) : null));
  },
};
