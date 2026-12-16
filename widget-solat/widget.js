// Waktu solat Batu Caves (JAKIM SGR01): the next prayer with time left, the 5 times of today, a tick for each prayer done.
const M = Modifier, P = ColorProvider, { Medium, SemiBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const K = { ground: P("#24262B", "#24262B"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#C3C4C5", "#C3C4C5"), muted: P("#A3A4A6", "#A3A4A6"), box: P("#383A3E", "#383A3E"), line: P("#77787C", "#77787C"), accent: P("#FFC24D", "#FFC24D"), onAccent: P("#24262B", "#24262B"), track: P("#494B4F", "#494B4F") };
const ZONE = "Asia/Kuala_Lumpur", TURN = 4;   // the prayer day turns at 4:00, so Isyak can be ticked after midnight
const PRAYERS = [{ id: "p1", name: "Subuh" }, { id: "p2", name: "Zohor" }, { id: "p3", name: "Asar" }, { id: "p4", name: "Maghrib" }, { id: "p5", name: "Isyak" }];

// DATES (start.js)
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const clockOf = now => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: ZONE, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value; return { day: dayAt(p.year, p.month, p.day), min: p.hour * 60 + p.minute }; };

// JAKIM method for Batu Caves, as in the app: Fajr and Isha 18°, Asr Shafi'i, the same minutes of ihtiyat
function timesOf(day) {
  const lat = 3.2379, lng = 101.6840, tz = 8, r = Math.PI / 180, { year: y, month: m, n: d } = partsOf(day);
  const A = Math.floor((14 - m) / 12), Y = y + 4800 - A, Mo = m + 12 * A - 3;
  const jd = d + Math.floor((153 * Mo + 2) / 5) + 365 * Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045 - 0.5 - lng / 360;
  const sun = t => { const D = jd + t / 24 - 2451545, g = (357.529 + 0.98560028 * D) % 360, q = (280.459 + 0.98564736 * D) % 360, Lm = (q + 1.915 * Math.sin(g * r) + 0.020 * Math.sin(2 * g * r)) % 360, e = 23.439 - 0.00000036 * D;
    const RA = Math.atan2(Math.cos(e * r) * Math.sin(Lm * r), Math.cos(Lm * r)) / r / 15, dec = Math.asin(Math.sin(e * r) * Math.sin(Lm * r)); let eq = q / 15 - ((RA % 24) + 24) % 24; eq -= 24 * Math.round(eq / 24); return { dec, eq }; };
  const noon = t => 12 - sun(t).eq;
  const ha = (a, t) => { const s = sun(t); return Math.acos((-Math.sin(a * r) - Math.sin(s.dec) * Math.sin(lat * r)) / (Math.cos(s.dec) * Math.cos(lat * r))) / r / 15; };
  const asr = t => { const s = sun(t), alt = -Math.atan(1 / (1 + Math.tan(Math.abs(lat * r - s.dec)))) / r; return noon(t) + ha(alt, t); };
  const z = noon(12), off = tz - lng / 15, T = { p1: z - ha(18, 5), p2: z, p3: asr(15), p4: z + ha(0.833, 18), p5: z + ha(18, 20) }, add = { p1: 2, p2: 3, p3: 1, p4: 2, p5: 1 };
  return PRAYERS.map(p => { const min = Math.ceil((T[p.id] + off) * 60) + add[p.id]; return { ...p, min, at: (day * 1440 + min - tz * 60) * 60000 }; });
}

// SYSTEM
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const label = (text, m = M) => Row(m, { verticalAlignment: middle, horizontalArrangement: gap(6) }, Icon("moon", M.size(20), { tint: K.soft }), say(text, 15, FontWeight.Normal, K.soft, M.weight(1, false)));
const pill = (text, onClick, fill, ink, m = M, high = 40, icon, enabled = true) => Button(m.height(high), { onClick, enabled, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: icon ? 12 : 14, end: icon ? 16 : 14 }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, SemiBold));
const tick = (done, ring, fill, mark, says) => Box((done ? M.size(22).background(fill, CircleShape) : M.size(22).border(2, ring, CircleShape)).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center }, done ? Icon("check", M.size(14), { tint: mark, bold: true }) : null);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));

const prayerDay = now => { const c = clockOf(now); return c.min < TURN * 60 ? { day: c.day - 1, min: c.min + 1440 } : c; };
const keyOf = day => String(day);
const doneOf = (s, day) => (s.day === keyOf(day) ? s.done : []);
const sayTime = (min, h12) => { const h = Math.floor(min / 60) % 24, mm = String(min % 60).padStart(2, "0"); return h12 ? (h % 12 || 12) + ":" + mm + (h < 12 ? " pagi" : h < 19 ? " ptg" : " mlm") : h + ":" + mm; };

widget = {
  initialState: { day: "", done: [], log: {} },
  refreshMinutes: 360,
  actions: {
    mark(ctx, a) {
      const s = ctx.state, k = keyOf(prayerDay(ctx.now).day);
      if (a.day !== k) return;   // a picture of the day before
      const others = doneOf(s, +k).filter(id => id !== a.id);
      Object.assign(s, { day: k, done: a.value ? [...others, a.id] : others });
      s.log = Object.fromEntries([...Object.entries(s.log).filter(([d]) => d !== k).slice(-27), [k, s.done.length]]);
    },
  },
  timeline(ctx) {
    const { day } = prayerDay(ctx.now), out = [];
    for (let i = 0; i <= 2; i++) { timesOf(day + i).forEach(p => out.push(p.at + 1000)); out.push(((day + i + 1) * 1440 + TURN * 60 - 480) * 60000 + 1000); }
    return out.filter(t => t > ctx.now).sort((a, b) => a - b).slice(0, 14).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), h12 = ctx.units.hours === 12;
    const { day, min } = prayerDay(ctx.now), list = timesOf(day), done = doneOf(ctx.state, day), k = keyOf(day);
    const started = list.filter(p => p.min <= min), cur = started[started.length - 1] ?? null, nextToday = list.find(p => p.min > min);
    const next = nextToday ?? { ...timesOf(day + 1)[0], tomorrow: true }, all = done.length === list.length;
    const todo = started.filter(p => !done.includes(p.id)).pop();   // the latest prayer whose time has come and is not ticked
    const tall = f === "tall" || f === "large" || (f === "wide" && W < 300 && H >= 260), tiny = W < 220, low = H < 200, narrow = W < 200;
    const plate = (m, compact, two = tiny) => Box(m.clip(RoundedCornerShape(16)).background(K.accent).padding({ horizontal: 12, vertical: 10 }), { contentAlignment: Alignment.TopStart },
      Column({ verticalArrangement: gap(4) },
        compact ? null : say(all ? "5 siap" : next.tomorrow ? "Esok" : tiny ? "Lepas ni" : "Seterusnya", tiny ? 13 : 15, FontWeight.Normal, K.onAccent),
        two ? [say(next.name, 20, FontWeight.Bold, K.onAccent, M, { autoSize: TextAutoSize.StepBased({ minFontSize: 13, maxFontSize: 20 }) }), say(sayTime(next.min, h12), 20, FontWeight.Bold, K.onAccent, M, { autoSize: TextAutoSize.StepBased({ minFontSize: 13, maxFontSize: 20 }) })]
          : say(next.name + " " + sayTime(next.min, h12), 28, FontWeight.Bold, K.onAccent, M, { autoSize: TextAutoSize.StepBased({ minFontSize: 15, maxFontSize: 28 }) }),
        compact ? null : Row({ verticalAlignment: middle, horizontalArrangement: gap(6) }, say("lagi", 13, Medium, K.onAccent), Chronometer({ base: next.at, countDown: true, color: K.onAccent, fontSize: 13, fontWeight: Medium }))));
    const main = (m, short, icon = !short) => { const words = n => (short ? n : "Dah " + n);
      return todo ? pill(words(todo.name), action("mark", { id: todo.id, value: true, day: k }), K.ink, K.ground, m, 44, icon ? "check" : null)
        : cur ? pill(short ? "Batal" : "Batal " + cur.name, action("mark", { id: cur.id, value: false, day: k }), K.box, K.ink, m, 44, null, done.includes(cur.id))
        : pill("Subuh", action("mark", { id: "p1", value: true, day: k }), K.box, K.ink, m, 44, null, false); };
    const root = (m, ...parts) => Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(m), parts));
    const row = (p, pitch) => { const on = done.includes(p.id), lit = p === next && !next.tomorrow, open = p.min <= min;
      if (narrow) return Row(M.fillMaxWidth().fillParentMaxHeight(pitch).toggleable(on, action("mark", { id: p.id, value: !on, day: k }), { enabled: open }), { verticalAlignment: middle, horizontalArrangement: gap(8) },
        tick(on, open ? K.ink : K.line, K.accent, K.onAccent, on ? "Dah solat" : "Belum"),
        Column(M.weight(1), { verticalArrangement: gap(4) }, say(p.name, 15, SemiBold, lit ? K.accent : on ? K.soft : K.ink), say(sayTime(p.min, false), 13, Medium, lit ? K.accent : K.soft, M, { fontFeatureSettings: "tnum" })));
      return Row(M.fillMaxWidth().fillParentMaxHeight(pitch).toggleable(on, action("mark", { id: p.id, value: !on, day: k }), { enabled: open }), { verticalAlignment: middle, horizontalArrangement: gap(10) },
        tick(on, open ? K.ink : K.line, K.accent, K.onAccent, on ? "Dah solat" : "Belum"),
        say(p.name, 15, SemiBold, lit ? K.accent : on ? K.soft : K.ink, M.weight(1), { maxLines: 2 }),
        say(sayTime(p.min, false), 15, Medium, lit ? K.accent : K.soft, M, { fontFeatureSettings: "tnum" })); };
    const rows = (room, m) => { const n = fits(room, narrow ? 50 : 38, ctx); return LazyColumn(m, items(list, { key: p => p.id }, p => row(p, 1 / Math.min(n, list.length)))); };
    if (f === "small") return root({ horizontal: 16, top: 16, bottom: 12 }, plate(M.weight(1).fillMaxWidth(), low), Spacer(M.height(8)), main(M.fillMaxWidth(), W < 200, W >= 170));
    if (H < 160 || (f === "wide" && W < 300)) return root({ horizontal: 16, vertical: 12 }, Row(M.fillMaxSize(), { horizontalArrangement: gap(12), verticalAlignment: middle }, plate(M.weight(1).fillMaxHeight(), true, W < 340), main(M.width(W < 340 ? 96 : 150), W < 340)));
    if (!tall) { const left = Math.min(W * 0.42, 170);
      return root({ horizontal: 16, vertical: 16 }, Row(M.fillMaxSize(), { horizontalArrangement: gap(16) }, Column(M.width(left).fillMaxHeight(), plate(M.weight(1).fillMaxWidth(), false), Spacer(M.height(8)), main(M.fillMaxWidth(), true)), rows(H - 32, M.weight(1).fillMaxHeight().padding({ end: 4 })))); }
    // Tall and large: the plate, the 5 rows, and in large the week as 7 dots of prayers done
    const week = f === "large" && H >= 360 ? Row(M.fillMaxWidth().height(24).padding({ horizontal: 4 }).semantics({ contentDescription: "Minggu ni" }), { verticalAlignment: middle, horizontalArrangement: gap(8) }, say("Minggu ni", 13, Medium, K.soft, M.weight(1)),
      Array.from({ length: 7 }, (_, i) => { const d = day - 6 + i, n = i === 6 ? done.length : ctx.state.log[keyOf(d)] ?? 0; return Box(M.size(10).background(i === 6 ? K.accent : n >= 5 ? K.ink : K.track, CircleShape)); })) : null;
    return root({ horizontal: 16, top: 16, bottom: 16 }, plate(M.fillMaxWidth().heightIn({ min: 96 }), false), Spacer(M.height(8)), rows(H - 150 - (week ? 36 : 0), M.weight(1).fillMaxWidth().padding({ horizontal: 4 })), week ? Spacer(M.height(12)) : null, week);
  },
};
