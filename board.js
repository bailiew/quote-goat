// ---- Leaderboard: groups ranked by the daily, plus your own scores ----
// The key is meant to be public. It can only call the goat_ functions in supabase/leaderboard.sql.
const API = "https://sxoxfhneolkoshsaldyi.supabase.co/rest/v1/rpc/goat_", API_KEY = "sb_publishable_F6ncMjz2eS2OFi2FchHteA_PEDvufSz";
const WRONG = {
  bad_name: "Names need 2 to 16 letters or numbers.", rude_name: "Please pick a different name.",
  bad_group: "Group names need 2 to 24 letters or numbers.", rude_group: "Please pick a different group name.",
  no_group: "No group has that code.", full: "That group is full.", too_many: "You've reached the limit of 20 groups.", not_member: "You're not in that group anymore."
};
async function api(fn, args) {
  let r, body;
  try {
    r = await fetch(API + fn, { method: "POST", headers: { apikey: API_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_secret: store.get("player", null), ...args }), signal: AbortSignal.timeout(12000) });
    body = r.status === 204 ? null : await r.json();
  } catch { throw new Error("Couldn't connect. Check your internet and try again."); }
  if (!r.ok) throw Object.assign(new Error(WRONG[body?.message] || "Something went wrong. Try again."), { code: body?.message });
  return body;
}

// ---- Scores on this device ----
const PREVIEW_DAY = new URLSearchParams(location.search).has("day");   // previewed days never count
const isoDay = n => new Date(n * 864e5).toISOString().slice(0, 10);
const sum = a => a.reduce((t, x) => t + x, 0);
function keepDaily() {   // remember a finished daily; safe to call again
  const s = store.get("daily", null), days = store.get("days", {});
  if (PREVIEW_DAY || !s || s.log?.length !== ROUNDS || s.day > today() || days[s.day]) return;
  days[s.day] = s.log.map(l => l.gain); store.set("days", days);
}
function keepClimb(pts) { store.set("climbs", store.get("climbs", 0) + 1); store.set("best", Math.max(store.get("best", 0), pts)); }
let sending = null;
function sendDailies() {   // nothing leaves this device until the player picks a name
  return sending ??= (async () => {
    const days = store.get("days", {});
    for (const d of Object.keys(days)) {
      if (!B.name || d < today() - 7 || store.get("sent", []).includes(+d)) continue;
      await api("submit", { p_day: isoDay(d), p_gains: days[d] }); store.set("sent", [...store.get("sent", []), +d].slice(-30));
    }
  })().finally(() => { sending = null; });
}

// ---- Screen ----
const B = { tab: "groups", name: store.get("name", ""), groups: [], code: store.get("group", ""), span: "today", rows: null, adding: false, loaded: false, invite: "" };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const pick = (items, now, set) => items.map(([k, label]) => { const b = el("button", { type: "button", textContent: label, onclick: () => set(k) }); b.setAttribute("aria-pressed", k === now); return b; });
let visit = 0;   // ignore replies that arrive after the player moved on
function note(m) { $("bmsg").textContent = m; }

function openBoard() { World.jump(0); show("board"); keepDaily(); note(""); B.adding = false; B.rows = null; drawBoard(); load(); $("bhome").focus({ preventScroll: true }); }
async function load() {
  const v = ++visit;
  try {
    if (store.get("player", null)) {
      const me = await api("me"); if (v !== visit) return;
      B.groups = me.groups; B.name = me.name || ""; store.set("name", B.name);
      await sendDailies().catch(() => {}); if (v !== visit) return;
      if (!B.groups.some(g => g.code === B.code)) B.code = B.groups[0]?.code || "";
    }
    B.loaded = true; drawBoard(); if (B.code) await loadRows(v);
  } catch (e) { if (v === visit) { note(e.message); B.failed = true; drawBoard(); } }
}
async function loadRows(v = ++visit) {
  B.rows = null; store.set("group", B.code); drawBoard();
  const rows = await api("board", { p_code: B.code, p_day: isoDay(today()) }); if (v !== visit) return;
  B.rows = rows; drawBoard();
}
function retry() { B.failed = false; note(""); drawBoard(); load(); }

function drawBoard() {
  $("btabs").replaceChildren(...pick([["groups", "Groups"], ["mine", "My scores"]], B.tab, k => { B.tab = k; note(""); drawBoard(); }));
  $("bbody").replaceChildren(...(B.tab === "mine" ? mine() : B.failed ? [el("button", { className: "go", textContent: "Try again", onclick: retry })] : !B.loaded ? [el("p", { textContent: "Loading..." })] : B.adding || B.invite || !B.groups.length ? adding() : group()));
  place();
}
function mine() {
  const days = store.get("days", {}), all = Object.values(days).map(sum), now = days[today()], best = Math.max(store.get("best", 0), ...all, 0);
  const stat = (label, value) => el("div", { className: "stat" }, label, el("b", { textContent: value }));
  const f = el("form", { className: "named", autocomplete: "off" }, nameBox(), el("button", { className: "go", textContent: "Save" }));
  f.onsubmit = e => { e.preventDefault(); submit(f, async () => { await saveName(f.elements.name.value); drawBoard(); note("Saved."); }); };
  return [el("div", { className: "stats" }, stat("Today's daily", now ? sum(now) : "Not yet"), stat("All dailies", sum(all)),
    stat("Highest climb", best ? `${BADGE[stageOf(best / 100)]} ${height(miles(best / 100))}` : "None yet"), stat("Climbs", store.get("climbs", 0) + all.length)), el("h2", { textContent: "Your name" }), f];
}
function group() {
  const key = B.span === "today" ? "today" : "total", rows = B.rows && [...B.rows].sort((a, b) => (b[key] ?? -1) - (a[key] ?? -1) || a.name.localeCompare(b.name));
  const list = el("ol", { className: "ranks" });
  rows?.forEach(r => {
    const pts = B.span === "today" ? r.today : r.days ? r.total : null, rank = pts == null ? "" : 1 + rows.filter(x => (x[key] ?? -1) > pts).length;
    list.append(el("li", { className: r.me ? "me" : "" }, el("i", { textContent: rank }), el("span", { textContent: r.name + (r.me ? " (you)" : "") }),
      el("b", { textContent: pts == null ? "Not yet" : B.span === "today" ? `${BADGE[stageOf(pts / 100)]} ${pts}` : pts.toLocaleString("en-US") })));
  });
  const leave = el("button", { className: "plain", textContent: "Leave group" });
  leave.onclick = () => { if (!leave.dataset.sure) { leave.dataset.sure = 1; leave.textContent = "Tap again to leave"; return; } submit(leave, async () => { await api("leave", { p_code: B.code }); B.groups = B.groups.filter(g => g.code !== B.code); B.code = B.groups[0]?.code || ""; drawBoard(); if (B.code) await loadRows(); }); };
  const invite = el("button", { className: "go", textContent: `Invite friends: ${B.code}` }); invite.onclick = () => sendInvite(invite);
  const tabs = el("div", { className: "cats mygroups" }, ...pick(B.groups.map(g => [g.code, g.name]), B.code, k => { B.code = k; note(""); loadRows().catch(fail); }));
  return [tabs, el("div", { className: "cats two" }, ...pick([["today", "Today's daily"], ["all", "All dailies"]], B.span, k => { B.span = k; drawBoard(); })),
    rows ? list : el("p", { textContent: "Loading..." }), invite,
    el("div", { className: "two" }, el("button", { className: "plain", textContent: "Add a group", onclick: () => { B.adding = true; note(""); drawBoard(); } }), leave)];
}
function fail(e) { note(e.message); B.failed = true; drawBoard(); }
function nameBox() { const i = el("input", { name: "name", value: B.name, maxLength: 16, placeholder: "Your name", autocomplete: "off", spellcheck: false }); i.setAttribute("aria-label", "Your name"); return i; }
function adding() {
  const who = nameBox(), out = [];
  if (!B.name) out.push(el("h2", { textContent: "Your name" }), el("div", { className: "named" }, who));
  const form = (title, label, button, max, value, go) => {
    const i = el("input", { maxLength: max, placeholder: label, value, autocomplete: "off", spellcheck: false }), f = el("form", { className: "named", autocomplete: "off" }, i, el("button", { className: "go", textContent: button }));
    i.setAttribute("aria-label", label);
    f.onsubmit = e => {
      e.preventDefault(); if (!who.value.trim()) { note("Add your name first."); return who.focus(); } if (!i.value.trim()) return i.focus();
      submit(f, async () => {
        if (!store.get("player", null)) newPlayer();
        B.code = await go(who.value, i.value); B.adding = false; B.invite = ""; B.span = "today"; history.replaceState(null, "", location.pathname); await load();
      });
    };
    out.push(el("h2", { textContent: title }), f);
  };
  form("Join a group", "Group code", "Join", 12, B.invite, (n, v) => api("join", { p_name: n, p_code: v }));
  form("Start a group", "Group name", "Create", 24, "", (n, v) => api("create", { p_name: n, p_group: v }));
  if (B.groups.length) out.push(el("button", { className: "plain", textContent: "Cancel", onclick: () => { B.adding = false; B.invite = ""; note(""); drawBoard(); } }));
  return out;
}
function newPlayer() { store.set("player", [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, "0")).join("")); }
async function saveName(n) { if (!store.get("player", null)) newPlayer(); B.name = await api("name", { p_name: n }); store.set("name", B.name); B.loaded = false; load(); }
async function submit(box, work) {   // one request at a time, with any problem shown under the title
  if (box.dataset.busy) return; box.dataset.busy = 1; note("");
  try { await work(); } catch (e) { note(e.message); if (e.code === "not_member") load(); } finally { delete box.dataset.busy; }
}
async function sendInvite(b) {
  const g = B.groups.find(x => x.code === B.code), text = `🐐 Join my Quote Goat group "${g.name}" with code ${g.code}\n${SITE}?join=${g.code}`;
  await shareText(text, b);
}
$("board-open").onclick = openBoard; $("bhome").onclick = () => { visit++; home(); };
$("toboard").onclick = () => { home(); openBoard(); };
keepDaily();
B.invite = (new URLSearchParams(location.search).get("join") || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 12).toUpperCase();
if (B.invite) openBoard(); else if (B.name) sendDailies().catch(() => {});
