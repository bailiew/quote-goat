// ---- Tuning: change the numbers here ----
const POINTS = { source: 40, who: 60, episode: 80 };     // 20 points is one hop, 100 is a new level: keep these multiples of 20
const ROUNDS = 6, EPISODE_SECONDS = 15;                  // minimum time left once only the episode remains
const LEVELS = { easy: ["Easy", 35], medium: ["Medium", 30], hard: ["Hard", 25], brutal: ["Brutal", 20] };   // seconds per quote
const DAILY = ["easy", "easy", "medium", "medium", "hard", "brutal"];   // the daily gets harder as it goes
const CATS = {
  disney: ["Disney", "Movie or show", "Character"], history: ["History", "Speech or moment", "Who said it"],
  scripture: ["Scripture", "Book", "Who said it"], movies: ["Film & TV", "Movie", "Character"], psych: ["Psych", "Show", "Character"], all: ["All"]
};
// climb (in stages, 100 points each) to miles
const ALT = [[0, .0004], [1, .0019], [2, .0076], [3, .25], [4, 4.4], [5, 12], [6, 250], [7.5, 870]];
// [miles, fact]: the game shows the highest unseen fact at or below you
const FACTS = [
  [0, "A honeybee beats its wings about 230 times a second. That's the buzz you hear."],
  [0, "The smell of fresh-cut grass is partly a distress signal from the grass."],
  [0, "A honeybee visits roughly 50 to 100 flowers on a single trip."],
  [.0008, "Bees can see ultraviolet patterns on petals that are invisible to you."],
  [.0019, "A basketball hoop is 10 feet up. You could dunk from here."],
  [.0019, "The longest recorded chicken flight lasted just 13 seconds."],
  [.0019, "Chickens descend from red junglefowl, which fly up into trees to sleep."],
  [.0024, "A mountain goat can leap about 12 feet in a single bound."],
  [.0034, "You're past the tallest giraffes, which reach about 18 feet."],
  [.0076, "A songbird's voice box can make two different notes at the same time."],
  [.0076, "Many songbirds migrate at night and use the stars to steer."],
  [.029, "You're higher than the Statue of Liberty is tall: 151 feet from heel to torch."],
  [.072, "You just passed Hyperion, the tallest known living tree: a coast redwood about 380 feet high."],
  [.19, "You're near the top of the Eiffel Tower, which stood about 1,000 feet tall when it opened."],
  [.25, "Hawks ride columns of rising warm air, so they can climb with barely a flap."],
  [.25, "A hawk's eyesight is several times sharper than a person's."],
  [.52, "You're above the Burj Khalifa, the world's tallest building at 2,717 feet."],
  [1, "You're more than a mile high. Denver, Colorado sits at exactly 5,280 feet."],
  [1.17, "You've passed the elevation of Moraine Lake in Canada, 6,181 feet. Fine rock dust from glaciers makes it turquoise."],
  [2.5, "Mountain goats live as high as 13,000 feet. You're above their usual range now."],
  [2.75, "You're higher than Mount Whitney, the tallest peak in the lower 48 states."],
  [4.4, "You're above Machapuchare in Nepal, a sacred peak that is closed to climbers."],
  [4.4, "A typical cumulus cloud weighs about a million pounds. It floats because it's so spread out."],
  [5.5, "You just cleared Mount Everest, 29,032 feet above sea level."],
  [6.6, "Passenger jets cruise around 35,000 feet, where thin air means less drag."],
  [7.1, "A Rüppell's vulture once hit a jet at 37,000 feet, the highest bird flight on record."],
  [11.4, "Concorde cruised as high as 60,000 feet, at twice the speed of sound."],
  [12, "Past about 12 miles, water boils at body temperature. Pilots need pressure suits."],
  [16.2, "The SR-71 Blackbird set its altitude record at 85,069 feet. You're above it."],
  [24.2, "Felix Baumgartner jumped from 24 miles up in 2012 and broke the sound barrier on the way down."],
  [50, "Most meteors burn up around 50 miles high, in the mesosphere."],
  [62, "You crossed the Kármán line, 62 miles up, a common definition of where space begins."],
  [100, "Auroras glow mostly 60 to 200 miles up, when particles from the Sun hit the air."],
  [250, "The International Space Station orbits about 250 miles up and circles Earth about every 90 minutes."],
  [250, "Astronauts on the space station see about 16 sunrises a day."],
  [320, "The Hubble Space Telescope has orbited a little over 300 miles up. It takes pictures like the starry sky around you."],
  [500, "You've reached the exosphere, where Earth's atmosphere fades into space."],
  [870, "Polaris Dawn flew about 870 miles high in 2024, the farthest people had been from Earth since Apollo."]
];

const BADGE = ["🐝", "🐔", "🐦", "🦅", "✈️", "🚀"];       // who you meet at each level, used when sharing and on the leaderboard
const SITE = "https://bailiew.github.io/quote-goat/";

// ---- Helpers ----
const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("winged." + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("winged." + k, JSON.stringify(v)); } catch {} } };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const miles = p => { let i = 0; while (i < ALT.length - 2 && p > ALT[i + 1][0]) i++; const [a, x] = ALT[i], [b, y] = ALT[i + 1]; return x * (y / x) ** Math.min(1, (p - a) / (b - a)); };
const fmtMi = m => (m < .1 ? m.toFixed(4) : m < 1 ? m.toFixed(2) : m < 20 ? m.toFixed(1) : Math.round(m)) + (m.toFixed(1) === "1.0" ? " mile" : " miles");
const feet = m => Math.round(m * 5280).toLocaleString("en-US") + " feet", height = m => m < 1 ? feet(m) : fmtMi(m);
const stageOf = p => Math.max(0, Math.min(5, Math.floor(p + .001)));

// ---- Answer checking: ignores case, punctuation and "the", forgives small typos ----
const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^(the|a|an) (?=.)/, "")
  .replace(/\b(ii|iii|iv|v|vi)\b/g, r => ({ ii: 2, iii: 3, iv: 4, v: 5, vi: 6 })[r]).replace(/^i (?=samuel|kings|chronicles|corinthians|thessalonians|timothy|peter|john)/, "1 ");
function dist(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i), pp;
  for (let i = 1; i <= a.length; i++) {
    const r = [i];
    for (let j = 1; j <= b.length; j++) {
      r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], pp[j - 2] + 1);
    }
    pp = p; p = r;
  }
  return p[b.length];
}
function matches(guess, answers) {
  const g = norm(guess); if (!g) return false;
  return answers.split("|").some(x => {
    const a = norm(x); if (a === g) return true;
    if (a.replace(/\D/g, "") !== g.replace(/\D/g, "")) return false;      // 1 Samuel is not 2 Samuel
    return dist(g, a) <= (a.length < 5 ? 0 : a.length < 9 ? 1 : 2);
  });
}

const SMALL = new Set(["the", "and", "for", "are", "may", "have", "was", "into", "her"]);
function matchesEpisode(guess, titles) {
  if (matches(guess, titles)) return true;
  const key = x => norm(x).split(" ").filter(w => w.length > 2 && !SMALL.has(w)), g = key(guess), t = key(titles.split("|")[0]);
  return t.length > 1 && t.filter(w => g.some(v => dist(v, w) <= (w.length < 5 ? 0 : 1))).length / t.length >= .6;
}

// ---- Game state ----
let cat = store.get("cat", "disney"), diff = store.get("diff", "easy"), G = null, tick = 0;
if (!CATS[cat]) cat = "disney"; if (!LEVELS[diff]) diff = "easy";

function show(id) { for (const s of ["menu", "fly", "end", "board"]) $(s).hidden = s !== id; place(); }
function panel(id) { for (const s of ["ask", "reveal"]) $(s).hidden = s !== id; place(); }
// On phones, typing screens always use the same short block at the top of the page, where a keyboard never reaches.
// Nothing waits for the keyboard to open, so nothing moves when it does.
const TOUCH = matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 1 && innerWidth < 768;
const CALM = matchMedia("(prefers-reduced-motion:reduce)").matches;
let spot = null;   // where the goat belongs; it glides there
function place() {   // keep the goat centred in whatever space the panels leave
  const typing = !$("fly").hidden && !$("ask").hidden || !$("board").hidden && $("board").classList.contains("asking");
  $("app").classList.toggle("tight", TOUCH && typing);
  const gap = [...document.querySelectorAll(".gap")].find(g => g.offsetParent), first = !spot; if (!gap) return;
  const r = gap.getBoundingClientRect();
  spot = TOUCH && typing ? { y: 190, s: .8 }   // out of sight behind the box, ready to climb when it closes
    : { y: r.top - $("sky").getBoundingClientRect().top + $("board").scrollTop + r.height * .6, s: Math.max(.62, Math.min(1.1, r.height / 190)) };
  if (first || CALM) { World.flyerY = spot.y; World.scale = spot.s; }
}
function glide() { if (!spot) return; World.flyerY += (spot.y - World.flyerY) * .16; World.scale += (spot.s - World.scale) * .16; }
// if a phone still slides the page, the game and the sky follow it
function fit() { const v = window.visualViewport; if (v) $("app").style.transform = $("sky").style.transform = v.offsetTop ? `translateY(${v.offsetTop}px)` : ""; place(); }

const today = () => { const d = new Date(), q = new URLSearchParams(location.search).get("day"), m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(q || ""); return m ? Date.UTC(m[1], m[2] - 1, m[3]) / 864e5 : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };   // ?day=2026-12-25 previews another day
const dayName = n => new Date(n * 864e5).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
// a started daily keeps its own quotes, even if the bank changes that day
function savedDaily(n) {
  const s = store.get("daily", null); if (!s || s.day !== n || !s.deck) return null;
  const deck = s.deck.map(([k, d, q]) => { const row = BANK[k]?.[d]?.find(r => r[0] === q); return row && card(k, d, row); });
  return deck.every(Boolean) ? { deck, log: s.log } : null;
}
function menu() {
  $("cats").innerHTML = Object.entries(CATS).map(([k, v]) => `<button data-k="${k}" aria-pressed="${k === cat}">${v[0]}</button>`).join("");
  $("diff").innerHTML = Object.entries(LEVELS).map(([k, v]) => `<button data-k="${k}" aria-pressed="${k === diff}">${v[0]}</button>`).join("");
  const n = today(), s = savedDaily(n), on = !!s;
  $("daily").textContent = on && s.log.length >= ROUNDS ? `Daily done: ${s.log.reduce((t, l) => t + l.gain, 0)} points` : on && s.log.length ? "Finish today's daily" : `Daily, ${dayName(n)}`;
}
function card(k, d, [q, source, who, note, episode, season]) {
  const sketch = note === "sketch", tv = sketch || note === "tv", l = k === "disney" || k === "movies" ? [tv ? "Show" : "Movie", sketch ? "Who said it" : "Character"] : CATS[k].slice(1);
  const steps = [{ label: l[0], a: source, pts: POINTS.source, ask: `Which ${l[0].toLowerCase()}?` }];
  if (who) steps.push({ label: l[1], a: who, pts: POINTS.who, ask: "Who said it?" });
  if (episode) { const e = sketch ? "Sketch" : "Episode"; steps.push({ label: e, a: episode, pts: POINTS.episode, ask: `Which ${e.toLowerCase()}?`, hint: season ? `${e} (S${season})` : e, ep: true }); }
  return { k, d, q, steps, ref: tv ? "" : note || "" };
}
function deal() {
  const cats = cat === "all" ? Object.keys(BANK) : [cat];
  const pool = cats.flatMap(k => BANK[k][diff].map(row => card(k, diff, row)));
  const seen = store.get("seen", []), score = new Map(pool.map(x => [x, seen.indexOf(x.q)]));
  const pick = shuffle(pool).sort((a, b) => score.get(a) - score.get(b)).slice(0, ROUNDS);   // unseen first, then longest ago
  store.set("seen", [...seen.filter(q => !pick.some(x => x.q === q)), ...pick.map(x => x.q)]);
  if (cat === "psych") pick.forEach(x => { x.steps[0].given = true; });   // the show is no secret here
  return shuffle(pick);
}
// Everyone gets the same daily: the date alone decides it. All five categories appear, plus one extra.
function seeded(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mixed(a, rand) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function dealDaily(n) {
  const rand = seeded(n * 7919), keys = Object.keys(BANK), extra = keys[rand() * keys.length | 0]; let cats;
  do cats = mixed([...keys, extra], rand); while (new Set(cats.map((k, i) => k + DAILY[i])).size < ROUNDS);   // never the same category and difficulty twice
  return cats.map((k, i) => { const rows = BANK[k][DAILY[i]]; return card(k, DAILY[i], rows[n % rows.length]); });   // stepping by day means no repeats from yesterday
}
function begin() {
  G = { deck: deal(), i: 0, pts: 0, log: [], facts: new Set(), name: `${CATS[cat][0]}, ${LEVELS[diff][0]}` };
  World.jump(0); show("fly"); ask();
}
function daily() {
  const n = today(), { deck, log } = savedDaily(n) || { deck: dealDaily(n), log: [] };
  G = { deck, day: n, i: log.length, pts: log.reduce((t, l) => t + l.gain, 0), log: log.map((l, i) => ({ x: deck[i], gain: l.gain })), facts: new Set(), name: `the ${dayName(n)} daily` };
 
  if (G.i >= ROUNDS) return end();
  World.jump(G.pts / 100); show("fly"); ask();
}
function slot(el, label, val, state) { el.className = "slot " + state; el.textContent = label; const b = document.createElement("b"); b.textContent = val; el.append(b); }
const has = n => G.got[n] || G.deck[G.i].steps[n].given;
const nextStep = () => G.deck[G.i].steps.findIndex((_, n) => !has(n));
function ask() {
  const x = G.deck[G.i]; G.got = x.steps.map(() => false); G.open = true;
  $("count").textContent = `Quote ${G.i + 1} of ${ROUNDS}`; $("cat").textContent = `${x.k === "psych" && !x.steps[0].given ? "TV" : CATS[x.k][0]}, ${LEVELS[x.d][0]}`;
  $("quote").textContent = `“${x.q}”`; $("quote").classList.toggle("long", x.q.length > 85);
  $("guess").value = ""; say(""); slots(); hud(); panel("ask"); $("guess").focus({ preventScroll: true });
  G.total = LEVELS[x.d][1] * 1000; G.ends = performance.now() + G.total; clearInterval(tick); tick = setInterval(clock, 50); clock();
}
function slots() {
  const x = G.deck[G.i], now = nextStep(), box = $("slots"); box.style.gridTemplateColumns = `repeat(${x.steps.length},minmax(0,1fr))`;
  box.replaceChildren(...x.steps.map((s, n) => { const el = document.createElement("div"); slot(el, has(n) ? s.label : s.hint || s.label, has(n) ? s.a.split("|")[0] : `+${s.pts}`, s.given ? "given" : G.got[n] ? "got" : n === now ? "now" : ""); return el; }));
  $("pass").textContent = G.got.some(Boolean) ? "Keep points, move on" : "Skip";
  if (now >= 0) $("guess").placeholder = x.steps[now].ask;
}
function say(m) { $("msg").textContent = m; }
function clock() {
  const left = Math.max(0, G.ends - performance.now()), k = left / G.total;
  $("time").firstElementChild.style.transform = `scaleX(${Math.ceil(k * 40) / 40})`; $("time").classList.toggle("low", k < .25);
  if (!left) { check($("guess").value, true); if (G.open) finish(true); }   // count whatever is already typed
}
function check(v, quiet) {
  const { steps } = G.deck[G.i], hit = s => (s.ep ? matchesEpisode : matches)(v, s.a);
  if (!norm(v)) return;
  const n = steps.findIndex((s, i) => !has(i) && hit(s));
  if (n < 0) {
    if (quiet) return;
    say(steps.some((s, i) => has(i) && hit(s)) ? "You already have that one." : "Not it. Try again.");
    const f = $("form"); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake"); $("guess").select(); return;
  }
  G.got[n] = true; $("guess").value = ""; slots();
  const now = nextStep(); if (now < 0) return finish();
  if (quiet) return;
  say("Yes!");
  if (steps[now].ep && G.ends - performance.now() < EPISODE_SECONDS * 1000) { G.total = EPISODE_SECONDS * 1000; G.ends = performance.now() + G.total; }
}
function finish(late) {
  if (!G.open) return; G.open = false; clearInterval(tick); $("guess").blur();
  const x = G.deck[G.i], gain = x.steps.reduce((t, s, n) => t + (G.got[n] ? s.pts : 0), 0);
  G.pts += gain; G.log.push({ x, gain });
  if (G.day) store.set("daily", { day: G.day, deck: G.deck.map(x => [x.k, x.d, x.q]), log: G.log.map(l => ({ gain: l.gain })) });
  if (G.day && G.log.length === ROUNDS) { keepDaily(); sendDailies().catch(() => {}); }
  $("gain").textContent = gain ? `+${gain} points` : late === true ? "Time's up" : "No points"; $("gain").classList.toggle("zero", !gain);
  $("said").textContent = `“${x.q}”`;
  $("answers").replaceChildren(...x.steps.map((s, n) => { const el = document.createElement("div"); slot(el, s.label, s.a.split("|")[0] + (!n && x.ref ? ` (${x.ref.replace(/^.* /, "")})` : ""), s.given ? "given" : G.got[n] ? "got" : "miss"); return el; }));
  const p = G.pts / 100; World.target = p; fact(p, "factAt", "fact", G.facts);
  $("next").textContent = G.i + 1 < ROUNDS ? "Next quote" : "See how high you climbed"; hud(); panel("reveal"); $("next").focus({ preventScroll: true });
}
function fact(p, at, el, used) {
  const m = miles(p) * 1.002, ok = FACTS.filter(f => f[0] <= m), fresh = ok.filter(f => !used.has(f)), pool = fresh.length ? fresh : ok;
  const top = pool[pool.length - 1][0], f = shuffle(pool.filter(x => x[0] === top))[0]; used.add(f);
  $(at).textContent = `At ${fmtMi(miles(p))}`; $(el).textContent = f[1];
}
function hud() { $("pts").textContent = G ? G.pts + " points" : ""; }
function next() { if (++G.i < ROUNDS) return ask(); if (!G.day) keepClimb(G.pts); end(); }
function end() {
  const p = G.pts / 100, s = stageOf(p);
  World.target = p; $("ename").textContent = height(miles(p)) + " high!";
  $("esum").textContent = `You scored ${G.pts} points in ${G.name}.`;
  $("ladder").innerHTML = Array.from({ length: 6 }, (_, i) => `<i class="${i <= s ? "on" : ""}"></i>`).join("");
  $("recap").replaceChildren(...G.log.map(({ x, gain }) => {
    const li = document.createElement("li"), q = document.createElement("div"), n = document.createElement("b"), a = document.createElement("span");
    q.textContent = `“${x.q}”`; n.textContent = "+" + gain; a.textContent = [x.steps[1], x.steps[0], ...x.steps.slice(2)].filter(Boolean).map(t => t.a.split("|")[0]).join(", "); li.append(q, n, a); return li;
  }));
  $("again").hidden = !!G.day; $("toboard").hidden = !G.day; $("share").textContent = "Share result"; $("home").textContent = G.day ? "Back to menu" : "Change category";
  show("end"); $("end").querySelector(".panel").scrollTop = 0;
}
async function shareText(text, b) {
  const was = b.textContent;
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); b.textContent = "Copied"; } }
  catch (e) { if (e.name !== "AbortError") b.textContent = "Couldn't share"; }
  if (b.textContent !== was) setTimeout(() => { b.textContent = was; }, 2000);
}
function shareResult() {
  const p = G.pts / 100, s = stageOf(p), path = BADGE.map((e, i) => i <= s ? e : "⬜").join("");
  return `🐐 Quote Goat: ${G.name.replace(/^the /, "")}\n${path}\n⛰️ ${height(miles(p))} high\n⭐ ${G.pts} points\n${SITE}`;
}
const share = () => shareText(shareResult(), $("share"));
function home() { clearInterval(tick); if (G) G.open = false; G = null; World.jump(0); show("menu"); menu(); }

// ---- Wiring ----
World.onFrame = p => { glide(); if ($("fly").hidden) return; const m = miles(p); $("miles").textContent = fmtMi(m); $("feet").textContent = m < 7.5 ? feet(m) : ""; };
$("cats").onclick = e => { const k = e.target.dataset.k; if (k) { cat = k; store.set("cat", k); menu(); $("cats").querySelector(`[data-k=${k}]`).focus(); } };
$("diff").onclick = e => { const k = e.target.dataset.k; if (k) { diff = k; store.set("diff", k); menu(); $("diff").querySelector(`[data-k=${k}]`).focus(); } };
$("form").onsubmit = e => { e.preventDefault(); if (G?.open) check($("guess").value); $("guess").focus({ preventScroll: true }); };
$("pass").onclick = () => finish();
$("play").onclick = begin; $("daily").onclick = daily; $("again").onclick = begin; $("next").onclick = next; $("quit").onclick = home; $("home").onclick = home; $("share").onclick = share;
window.visualViewport?.addEventListener("resize", fit); window.visualViewport?.addEventListener("scroll", fit); addEventListener("resize", fit);
new ResizeObserver(place).observe($("ask")); new ResizeObserver(place).observe($("reveal"));
menu(); hud(); fit(); World.start(); document.fonts?.ready.then(place);
