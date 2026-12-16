// Fokus Aspek: the weakest of the 5 aspects of the app's chart, large in its own colour, with the next checklist item of that aspect today,
// the scores of the other 4 as bars, and the checklist of the weak one today. Each morning a scheduled task copies the scores, the checklist and the mission into data.json.
const M = Modifier, { Normal, Medium, SemiBold, Bold, ExtraBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const ZONE = "Asia/Kuala_Lumpur", TURN = 4;
// Space, as in the app: a deep navy sky, light ink, each aspect in its own colour, the button in the app's gold.
const K = { top: "#1E2A63", low: "#080B18", ink: "#EEF1FF", soft: "#B4BCE0", track: Color("#EEF1FF").copy({ alpha: 0.14 }), gold: "#FFD59A", onGold: "#231A05" };
const COL = { Spiritual: "#8EA2FF", Mental: "#4ADE80", Physical: "#FACC15", Social: "#FB923C", "Action & Quitting": "#FF8A8A" };
// The app's scores and checklist as they stood when this widget was made; data.json replaces them each morning.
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
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const sayTime = (min, h12) => { const h = Math.floor(min / 60) % 24, mm = String(min % 60).padStart(2, "0"); return h12 ? (h % 12 || 12) + ":" + mm + (h < 12 ? " pagi" : h < 19 ? " ptg" : " mlm") : h + ":" + mm; };
const text = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const num = v => (typeof v === "number" && isFinite(v) ? v : -1);

widget = {
  initialState: { feed: null }, refreshMinutes: 180,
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
  // The next item of an aspect changes with the hour: a picture at each item's time and at the 4am turn of the day.
  timeline(ctx) {
    const { day } = lifeDay(ctx.now), base = ctx.state.feed?.habits?.length ? ctx.state.feed.habits : SAMPLE_H, out = [];
    for (let i = 0; i <= 1; i++) { habitsOf(day + i, base).forEach(h => out.push(h.ms + 60000)); out.push(msOf(day + i, 1440 + TURN * 60) + 1000); }
    return out.filter(t => t > ctx.now).sort((a, b) => a - b).slice(0, 24).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, h12 = ctx.units.hours === 12, fs = Math.min(ctx.fontScale, 1.3), E = W < 150 || H < 130 ? 16 : 20;
    const { day, min } = lifeDay(ctx.now), feed = ctx.state.feed, aspects = feed ? feed.aspects : SAMPLE_A, list = habitsOf(day, feed?.habits?.length ? feed.habits : SAMPLE_H);
    const done = feed && feed.day === isoDay(day) ? feed.done : [], old = feed?.at && ctx.now - feed.at > 48 * 3600000 ? Math.floor((ctx.now - feed.at) / DAY) : 0;
    // The weakest aspect: the lowest score; of equal ones, the one with an item still open today.
    const openOf = a => list.filter(h => h.aspect === a.key && !done.includes(h.id)), scored = aspects.filter(a => a.score >= 0);
    const low = Math.min(...scored.map(a => a.score)), ties = scored.filter(a => a.score === low), weak = ties.find(a => openOf(a).length) ?? ties[0] ?? null;
    const tint = weak ? COL[weak.key] ?? K.gold : K.gold, mine = weak ? list.filter(h => h.aspect === weak.key) : [], open = weak ? openOf(weak) : [];
    const next = open.find(h => h.min > min) ?? open[open.length - 1];
    const tip = !weak ? "Bagi markah dalam app" : next ? next.name + " · " + sayTime(next.min, h12) : mine.length ? "Checklist " + weak.name + " hari ni siap" : "Tambah checklist " + weak.name + " dalam app";
    const label = old ? "Sync " + old + " hari lepas" : "Fokus sekarang", hero = weak ? weak.name : "Belum ada markah", score = weak ? weak.score + "/10 · paling rendah" : "Chart kosong lagi";
    const m = feed ? feed.mission : { name: "Zikir harian sampai Raya", cur: 2, target: 85, unit: "hari" }, mission = m.name && m.target > 0 ? "Misi: " + m.name + " · " + m.cur + "/" + m.target + " " + m.unit : null;
    // A bar of 1 aspect: its name and score over a track that its colour fills by the score. A dash and "belum" when the app has no score yet.
    const narrow = f === "wide" ? (W - 56) / 2 < 200 : W < 200, rowM = part => part ? M.fillMaxWidth().fillParentMaxHeight(part) : M.fillMaxWidth().heightIn({ min: 44 }).padding({ vertical: 4 });
    const bar = (a, part) => { const c = COL[a.key] ?? K.gold, has = a.score >= 0, me = a === weak;
      return Column(rowM(part).semantics({ contentDescription: a.name + (has ? ", " + a.score + " dari 10" : ", belum ada markah") }), { verticalArrangement: Arrangement.Center },
        Row({ verticalAlignment: middle }, say(a.name, 13, me ? Bold : Medium, me ? c : K.ink, M.weight(1), { maxLines: 2 }), say(has ? a.score + "/10" : "belum", 13, Bold, me ? c : K.soft, M, { fontFeatureSettings: "tnum" })),
        Box(M.padding({ top: 5 }).fillMaxWidth().height(6).clip(CircleShape).background(K.track), Box(M.fillMaxWidth(has ? Math.max(0.04, a.score / 10) : 0.0001).fillMaxHeight().background(has && a.score > 0 ? c : K.track, CircleShape)))); };
    const item1 = (h, part) => { const on = done.includes(h.id);
      const name = say(h.name, 13, Medium, K.ink, narrow ? M : M.weight(1), { maxLines: narrow ? 3 : 2 }), time = say(sayTime(h.min, h12), 13, Medium, K.soft);
      return Row(rowM(part), { verticalAlignment: middle, horizontalArrangement: gap(8) },
        Icon(on ? "checkCircleFilled" : "circle", M.size(18), { tint: on ? tint : K.soft, contentDescription: on ? "Dah buat" : "Belum" }), narrow ? Column(M.weight(1), name, time) : [name, time]); };
    const headItem = part => item({ key: "head" }, Box(rowM(part), { contentAlignment: Alignment.BottomStart }, say("Checklist " + weak.name + " hari ni", 13, Bold, tint, M, { maxLines: 2 })));
    const others = aspects.filter(a => a !== weak);
    const bars = (room, pitch, extra) => { const k = f === "large" ? fits(room, pitch, ctx) : null;
      return LazyColumn(M.weight(1).fillMaxWidth(), items(others, { key: a => a.key || a.name }, a => bar(a, k && 1 / k)),
        extra && mine.length ? [headItem(k && 1 / k), items(mine, { key: h => h.id }, h => item1(h, k && 1 / k))] : null); };
    const root = (...kids) => Surface({ color: Brush.verticalGradient([K.top, K.low]), contentColor: K.ink }, ...kids);
    const top = (z, lines) => [say(label, 13, Medium, K.soft, M.height(18 * fs), fit(11, 13)), say(hero, z, ExtraBold, tint, M, { maxLines: 1, ...fit(15, z) }), say(score, 13, Medium, K.ink, M, { maxLines: 2 }), say(tip, 13, Normal, K.soft, M.padding({ top: 4 }), { maxLines: lines })];
    if (H < 160) return root(Row(M.fillMaxSize().padding({ horizontal: 16, vertical: 10 }), { horizontalArrangement: gap(12), verticalAlignment: middle },
      Column(M.weight(1), say(label, 13, Medium, K.soft, M, fit(10, 13)), say(hero, 20, ExtraBold, tint, M, fit(13, 20))), Column(M.weight(1), say(score, 13, Medium, K.ink, M, { maxLines: 2 }), say(tip, 13, Normal, K.soft, M, { maxLines: 2 }))));
    if (f === "small") return root(Column(M.fillMaxSize().padding({ horizontal: E, top: E - 4, bottom: 12 }),
      say(label, 13, Medium, K.soft, M.height(18 * fs), fit(11, 13)),
      LazyColumn(M.weight(1).fillMaxWidth(), item({ key: "hero" }, Column(M.fillMaxWidth().padding({ bottom: 8 }), say(hero, 28, ExtraBold, tint, M, { maxLines: 1, ...fit(15, 28) }), say(score, 13, Medium, K.ink, M, { maxLines: 2 }), say(tip, 13, Normal, K.soft, M.padding({ top: 4 }), { maxLines: 4 }))),
        items(others, { key: a => a.key || a.name }, a => bar(a, null)), mine.length ? [headItem(null), items(mine, { key: h => h.id }, h => item1(h, null))] : null)));
    if (f === "wide") return root(Row(M.fillMaxSize().padding(E), { horizontalArrangement: gap(16) },
      Column(M.weight(1).fillMaxHeight(), ...top(28, 3).slice(0, H >= 190 && W >= 300 ? 4 : 3)),
      Column(M.weight(1).fillMaxHeight(), bars(H - 2 * E, 44, true))));
    // Tall and large: the words on the sky, the bars, in a high cell the checklist of the weak aspect, the mission, the button.
    const z = f === "large" ? 34 : 28, headH = (18 + 4 + z * 1.2 + 18 + 4 + 2 * 18 + 12) * fs, foot = mission ? (narrow ? 64 : 40) : 0;
    return root(Column(M.fillMaxSize().padding({ horizontal: E, top: E, bottom: 16 }), ...top(z, 2), Spacer(M.height(12)),
      bars(H - E - 16 - headH - foot, narrow ? 64 : 40, true),
      mission ? say(mission, 13, Medium, K.soft, M.padding({ top: 6 }), { maxLines: narrow ? 4 : 2 }) : null));
  },
};
