// =====================================================================
//  EL TIGRE · app
// =====================================================================
"use strict";
const $ = s => document.querySelector(s);
const KEY = "tigre.v1";
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DIAS_C = ["D", "L", "M", "X", "J", "V", "S"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// ---------- Estado ----------
let S = load();
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  s = s || {};
  s.days = s.days || {};
  s.settings = s.settings || { url: "", token: "" };
  s.logros = s.logros || {};
  s.dirty = s.dirty || [];
  return s;
}
function save(date) {
  if (date) {
    const d = S.days[date]; if (d) d.updated = Date.now();
    if (!S.dirty.includes(date)) S.dirty.push(date);
  }
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("No se pudo guardar en el móvil"); }
  scheduleSync();
}

// ---------- Fechas ----------
const pad = n => String(n).padStart(2, "0");
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };
const TODAY = () => keyOf(new Date());
let SEL = TODAY();
const day = k => (S.days[k] = S.days[k] || {});
const peek = k => S.days[k] || {};
const nice = k => { const d = dateOf(k); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const weekNum = k => Math.floor((dateOf(k) - dateOf(PLAN.inicio.fecha)) / 864e5 / 7) + 1;

// ---------- Plan del día ----------
function planOf(k) {
  const base = SEMANA[dateOf(k).getDay()];
  const d = peek(k);
  const tipo = d.tipo || base.tipo;
  let gym = base.gym;
  if (base.gymDesdeSemana && weekNum(k) < base.gymDesdeSemana) gym = null;
  return { ...base, tipo, gym, gymBloqueado: base.gym && !gym ? base.gymDesdeSemana : null };
}
const num = v => (typeof v === "number" && isFinite(v) ? v : null);
const fmt = (n, d = 1) => (n == null ? "—" : n.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- Nutrición ----------
function itemMacros({ food, q }) {
  const f = FOODS[food]; const m = f.per === "g" ? q / 100 : q;
  return { k: f.k * m, p: f.p * m, c: f.c * m, f: f.f * m };
}
const addM = (a, b) => ({ k: a.k + b.k, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f });
const ZERO = { k: 0, p: 0, c: 0, f: 0 };
function mealOptions(meal) { return meal.parts[0].pick; }
function mealChoice(k, meal) {
  const st = (peek(k).meals || {})[meal.id] || {};
  const opts = mealOptions(meal);
  return opts.find(o => o.id === st.opt) || opts.find(o => o.id === meal.parts[0].def) || opts[0];
}
function mealItems(k, meal, plan) {
  let items = [...mealChoice(k, meal).items];
  if (meal.id === "cena" && plan.libre && ((peek(k).meals || {}).cena || {}).libre) return LIBRE[0].items;
  const x = (((peek(k).meals || {})[meal.id]) || {}).x || 1;
  if (x !== 1) items = items.map(i => ({ ...i, q: Math.round(i.q * x * 100) / 100 }));
  return items;
}
function dayNutrition(k) {
  const plan = planOf(k), tpl = DAY_TEMPLATES[plan.tipo], d = peek(k), meals = d.meals || {};
  let eaten = ZERO, planned = ZERO, done = 0, need = 0;
  for (const m of tpl.comidas) {
    const mac = mealItems(k, m, plan).map(itemMacros).reduce(addM, ZERO);
    if (!m.optional) { need++; planned = addM(planned, mac); }
    if ((meals[m.id] || {}).done) { eaten = addM(eaten, mac); if (!m.optional) done++; }
  }
  for (const x of d.extra || []) eaten = addM(eaten, { k: x.k || 0, p: x.p || 0, c: 0, f: 0 });
  const target = tpl.kcal() + (dateOf(k).getDay() === 6 ? (PLAN.objetivos.sabadoExtra || 0) : 0);
  const ok = need > 0 && done === need && eaten.k <= target + 100;
  const over = eaten.k > target + 100;
  return { eaten, planned, target, done, need, ok, over, any: done > 0 || (d.extra || []).length > 0 };
}

// ---------- Cuerpo ----------
const sortedDays = () => Object.keys(S.days).sort();
function latest(field, sub, beforeK) {
  const ks = sortedDays().reverse();
  for (const k of ks) {
    if (beforeK && k > beforeK) continue;
    const d = S.days[k]; const v = sub ? (d[sub] || {})[field] : d[field];
    if (num(v) != null) return { v, k };
  }
  return null;
}
function weekAvg(k = TODAY()) {
  const v = []; for (let i = 0; i < 7; i++) { const w = num(peek(addDays(k, -i)).peso); if (w != null) v.push(w); }
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
function navy(waist, neck, h = PLAN.perfil.altura) {
  if (!(waist > neck)) return null;
  return 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(h)) - 450;
}
function body() {
  const peso = latest("peso"), cint = latest("cintura", "medidas"), cue = latest("cuello", "medidas");
  const w = peso ? peso.v : null;
  const waist = cint ? cint.v : null, neck = cue ? cue.v : null;
  const bf = waist && neck ? navy(waist, neck) : null, lean = bf != null && w ? w * (1 - bf / 100) : null;
  const dom = latest("dominadas", "tests"), flex = latest("flexiones", "tests"), coo = latest("cooper", "tests");
  return { w, peso, avg: tendencia(), waist, neck, bf, lean,
    dom: dom ? dom.v : null, flex: flex ? flex.v : null, coo: coo ? coo.v : null };
}
const clamp01 = x => Math.max(0, Math.min(1, x));
// Punto de partida: el primer registro real, o el del plan si aún no hay
function startOf(field, sub, fallback) {
  for (const k of sortedDays()) { const d = S.days[k]; const v = sub ? (d[sub] || {})[field] : d[field]; if (num(v) != null) return v; }
  return fallback;
}
const START = () => ({ peso: startOf("peso", null, null), cintura: startOf("cintura", "medidas", null), cuello: startOf("cuello", "medidas", null) });

// ---------- Experiencia y logros ----------
function dayXP(k) {
  const d = peek(k), plan = planOf(k); let xp = 0;
  if (num(d.peso) != null) xp += 10;
  if ((d.agua || 0) >= PLAN.objetivos.agua) xp += 10;
  if (d.boxeo === true) xp += 30;
  if ((d.gym || {}).done) xp += 30;
  if (dayNutrition(k).ok) xp += 20;
  if (d.medidas && Object.keys(d.medidas).length) xp += 20;
  if (d.tests && Object.keys(d.tests).length) xp += 20;
  if ((d.checkin || {}).hecho) xp += 5;
  if (d.diario) xp += 5;
  if (d.rpe && Object.keys(d.rpe).length) xp += 5;
  return xp;
}
function totalXP() { return sortedDays().reduce((s, k) => s + dayXP(k), 0) + retosXP(); }
const LEVEL_XP = 300;
function streakPeso() {
  let n = 0, k = TODAY();
  if (num(peek(k).peso) == null) k = addDays(k, -1);
  while (num(peek(k).peso) != null && n < 3660) { n++; k = addDays(k, -1); }
  return n;
}
function checkLogros(silent) {
  const b = body(), ks = sortedDays();
  const boxeo = ks.filter(k => S.days[k].boxeo === true).length;
  const gym = ks.filter(k => (S.days[k].gym || {}).done).length;
  let agua7 = 0, run = 0;
  for (let i = 0; i < 400; i++) { const k = addDays(TODAY(), -i); if ((peek(k).agua || 0) >= PLAN.objetivos.agua) { run++; agua7 = Math.max(agua7, run); } else if (i > 0) run = 0; }
  let finde = false;
  for (const k of ks) { const d = dateOf(k); if (d.getDay() === 0) { const sat = addDays(k, -1); if (dayNutrition(k).ok && dayNutrition(sat).ok) finde = true; } }
  const avg = b.avg, start = START().peso;
  const cond = {
    primer_pesaje: !!b.peso, racha7: streakPeso() >= 7, boxeo10: boxeo >= 10, gym10: gym >= 10, finde,
    menos1: avg != null && avg <= start - 1, menos5: avg != null && avg <= start - 5,
    bajo80: avg != null && avg < 80, bajo75: avg != null && avg < 75,
    cintura100: b.waist != null && b.waist < 100, dominadas5: (b.dom || 0) >= 5, agua7: agua7 >= 7,
  };
  for (const l of LOGROS) if (cond[l.id] && !S.logros[l.id]) {
    S.logros[l.id] = TODAY();
    if (!silent) toast(`${l.e} Logro: ${l.n}`);
  }
}

// ---------- Reporte diario ----------
const ESTADOS = {
  gym_box: { e: "🥊🏋️", t: "Gimnasio y boxeo", c: "var(--ok)" },
  gym:     { e: "🏋️", t: "Gimnasio, sin boxeo", c: "#ffb066" },
  box:     { e: "🥊", t: "Boxeo, sin gimnasio", c: "#ffb066" },
  nada:    { e: "😴", t: "Ni gimnasio ni boxeo", c: "var(--bad)" },
};
function localEstado(k) {
  const d = peek(k), box = d.boxeo === true, gym = !!(d.gym || {}).done;
  return box && gym ? "gym_box" : gym ? "gym" : box ? "box" : "nada";
}
const reporteDe = k => (S.reportes || []).find(r => r.fecha === k);
const estadoDe = k => { const r = reporteDe(k); return r && ESTADOS[r.estado] ? r.estado : localEstado(k); };
async function fetchReportes() {
  if (!S.settings.url || !navigator.onLine) return;
  try {
    const u = S.settings.url + (S.settings.url.includes("?") ? "&" : "?") + "action=reportes&token=" + encodeURIComponent(S.settings.token);
    const j = await call(u);
    if (j.ok && Array.isArray(j.reportes)) { S.reportes = j.reportes; localStorage.setItem(KEY, JSON.stringify(S)); renderTigre(); }
  } catch (e) { /* sin reporte nuevo: se queda el último guardado */ }
}
function reporteCard() {
  const ayer = addDays(TODAY(), -1), r = reporteDe(ayer) || (S.reportes || [])[0];
  const k = r ? r.fecha : ayer, est = ESTADOS[r && ESTADOS[r.estado] ? r.estado : localEstado(k)];
  const strip = Array.from({ length: 7 }, (_, i) => addDays(TODAY(), i - 7)).map(x => {
    const s = ESTADOS[estadoDe(x)];
    return `<div class="rs"><b>${s.e}</b><span>${DIAS_C[dateOf(x).getDay()]}</span></div>`;
  }).join("");
  const dat = (r && r.datos) || {};
  return `<div class="card rep" style="border-left:5px solid ${est.c}">
    <h2>📋 Reporte · ${cap(nice(k))}</h2>
    <div class="estado" style="color:${est.c}"><b>${est.e}</b>${r ? esc(r.titulo || est.t) : est.t}</div>
    ${r ? `${r.plan ? `<div class="sub">${esc(r.plan)}</div>` : ""}
      ${r.resumen ? `<p class="rtxt">${esc(r.resumen)}</p>` : ""}
      ${(r.puntos || []).length ? `<ul class="rules">${r.puntos.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:10px">
        ${dat.peso != null && dat.peso !== "" ? `<span class="pill">⚖️ ${fmt(+dat.peso)} kg</span>` : ""}
        ${dat.kcal != null ? `<span class="pill">🍽️ ${Math.round(+dat.kcal)} / ${dat.objetivo_kcal || "—"} kcal</span>` : ""}
        ${dat.proteina != null ? `<span class="pill">💪 ${Math.round(+dat.proteina)} g prot</span>` : ""}
        ${dat.agua_ml != null ? `<span class="pill">💧 ${(+dat.agua_ml / 1000).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 2 })} L</span>` : ""}
      </div>`
      : `<div class="sub">Calculado en el móvil. El reporte de Claude llega cada noche a las 00:00.</div>`}
    <div class="repstrip">${strip}</div>
  </div>`;
}

// ---------- UI común ----------
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("on"), 2600); }
function weekStrip(id) {
  const ks = []; for (let i = -3; i <= 3; i++) ks.push(addDays(SEL, i));
  const days = ks.map(k => {
    const d = dateOf(k), p = planOf(k), dd = peek(k), n = dayNutrition(k), past = k < TODAY();
    const dots = [];
    dots.push(n.ok ? "ok" : (past && n.any) || n.over ? "bad" : "");
    if (p.boxeo) dots.push(dd.boxeo === true ? "ok" : dd.boxeo === false ? "bad" : "");
    if (p.gym) dots.push((dd.gym || {}).done === true ? "ok" : (dd.gym || {}).done === false ? "bad" : "");
    return `<button class="wd ${k === SEL ? "sel" : ""} ${k === TODAY() ? "today" : ""}" data-day="${k}"><small>${DIAS_C[d.getDay()]}</small><strong>${d.getDate()}</strong><span class="dots">${dots.map(c => `<i class="${c}"></i>`).join("")}</span></button>`;
  }).join("");
  return `<div class="week" data-week="${id}"><button class="nav" data-shift="-7" aria-label="Semana anterior">‹</button><div class="days">${days}</div><button class="nav" data-shift="7" aria-label="Semana siguiente">›</button></div>`;
}
function bindWeek(root) {
  root.querySelectorAll("[data-day]").forEach(b => b.onclick = () => { SEL = b.dataset.day; renderAll(); });
  root.querySelectorAll("[data-shift]").forEach(b => b.onclick = () => { SEL = addDays(SEL, +b.dataset.shift); renderAll(); });
  const w = root.querySelector(".week .days"); if (!w) return;
  let x0 = null;
  w.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
  w.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { SEL = addDays(SEL, dx < 0 ? 1 : -1); renderAll(); } x0 = null; });
}
function openSheet(html, bind) {
  $("#sheetIn").innerHTML = html; $("#sheet").classList.add("on");
  $("#sheet").onclick = e => { if (e.target.id === "sheet") closeSheet(); };
  bind && bind($("#sheetIn"));
}
function closeSheet() { $("#sheet").classList.remove("on"); }
const parseNum = v => { const n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : null; };

// =====================================================================
//  PESTAÑA 1 · EL TIGRE
// =====================================================================
function avatarSVG(lvl, b) {
  // Tigre boxeador original: cabeza con orejas y rayas, guantes
  const belly = clamp01(((b.w ?? 80) - 65) / 20); // más barriga cuanto más lejos del objetivo
  const bw = 20 + belly * 14;
  return `<svg viewBox="0 0 120 170" aria-label="Tu tigre">
  <ellipse cx="60" cy="164" rx="34" ry="4" fill="#000" opacity=".35"/>
  <line x1="50" y1="120" x2="42" y2="160" stroke="#f4f4f6" stroke-width="7" stroke-linecap="round"/>
  <line x1="70" y1="120" x2="78" y2="160" stroke="#f4f4f6" stroke-width="7" stroke-linecap="round"/>
  <rect x="36" y="154" width="16" height="8" rx="4" fill="#ff7a1a"/><rect x="68" y="154" width="16" height="8" rx="4" fill="#ff7a1a"/>
  <ellipse cx="60" cy="95" rx="${bw}" ry="30" fill="#ff8a2a"/>
  <path d="M${60 - bw + 6} 86 l10 4 M${60 + bw - 6} 86 l-10 4 M${60 - bw + 4} 100 l9 3 M${60 + bw - 4} 100 l-9 3" stroke="#1a0d00" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="60" cy="102" rx="${bw * 0.55}" ry="18" fill="#fff3e6"/>
  <rect x="${60 - bw}" y="112" width="${bw * 2}" height="10" rx="4" fill="#1d4ed8"/>
  <line x1="${60 - bw + 4}" y1="80" x2="20" y2="62" stroke="#ff8a2a" stroke-width="8" stroke-linecap="round"/>
  <line x1="${60 + bw - 4}" y1="80" x2="100" y2="62" stroke="#ff8a2a" stroke-width="8" stroke-linecap="round"/>
  <circle cx="18" cy="58" r="11" fill="#e11d2e"/><circle cx="102" cy="58" r="11" fill="#e11d2e"/>
  <path d="M38 22 l-4 -14 l14 8 z M82 22 l4 -14 l-14 8 z" fill="#ff8a2a"/>
  <circle cx="60" cy="40" r="26" fill="#ff8a2a"/>
  <path d="M60 15 v9 M50 17 l3 8 M70 17 l-3 8 M35 38 h9 M85 38 h-9 M36 47 h7 M84 47 h-7" stroke="#1a0d00" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="60" cy="50" rx="14" ry="10" fill="#fff3e6"/>
  <circle cx="50" cy="37" r="3.5" fill="#1a0d00"/><circle cx="70" cy="37" r="3.5" fill="#1a0d00"/>
  <path d="M56 45 h8 l-4 4 z" fill="#1a0d00"/><path d="M54 52 q6 5 12 0" stroke="#1a0d00" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <text x="60" y="105" text-anchor="middle" font-size="11" font-weight="800" fill="#7a3f10">${lvl}</text>
</svg>`;
}
function stat(label, value, frac, color = "var(--acc)") {
  return `<div class="stat"><div class="lab"><span>${label}</span><span>${value}</span></div><div class="bar"><i style="width:${Math.round(clamp01(frac) * 100)}%;background:${color}"></i></div></div>`;
}
function renderTigre() {
  const b = body(), O = PLAN.objetivos, xp = totalXP(), lvl = 1 + Math.floor(xp / LEVEL_XP), inLvl = xp % LEVEL_XP;
  const t = TODAY(), d = peek(t);
  const st0 = START(), bfStart = st0.cintura && st0.cuello ? navy(st0.cintura, st0.cuello) : null;
  const leanStart = bfStart != null && st0.peso ? st0.peso * (1 - bfStart / 100) : null;
  const fPeso = st0.peso && b.w ? (st0.peso - (b.avg ?? b.w)) / (st0.peso - O.peso) : 0;
  const fGrasa = b.bf != null && bfStart != null ? (bfStart - b.bf) / (bfStart - O.grasa) : 0;
  const fMus = b.lean != null && leanStart != null ? Math.max(0.04, (b.lean - leanStart + 0.0001) / Math.max(0.5, O.magra - leanStart)) : 0;
  const fFuerza = b.dom == null && b.flex == null ? 0 : (Math.min((b.dom || 0) / O.dominadas, 1) + Math.min((b.flex || 0) / O.flexiones, 1)) / 2;
  const fCardio = b.coo ? b.coo / O.cooper : 0;
  const agua = d.agua || 0, vasos = Math.round(O.agua / 250);
  const st = streakPeso();
  // mes
  const now = dateOf(t), y = now.getFullYear(), m = now.getMonth();
  const first = new Date(y, m, 1, 12), lead = (first.getDay() + 6) % 7, nd = new Date(y, m + 1, 0).getDate();
  let cells = ["L", "M", "X", "J", "V", "S", "D"].map(x => `<div class="h">${x}</div>`).join("") + "<div></div>".repeat(lead);
  for (let i = 1; i <= nd; i++) {
    const k = keyOf(new Date(y, m, i, 12)), x = dayXP(k), s = x >= 60 ? 3 : x >= 30 ? 2 : x > 0 ? 1 : 0;
    cells += `<div class="d s${s} ${k === t ? "today" : ""} ${k > t ? "fut" : ""}">${i}</div>`;
  }
  const rt = ritmo(), DB = debut();
  $("#pTigre").innerHTML = reporteCard() + semanalCard() + checkinCard() + `
  <div class="card">
    <div class="hero">
      <div class="avatar">${avatarSVG(lvl, b)}</div>
      <div>
        <div class="lvl"><b>Nivel ${lvl}</b><div class="xpbar"><i style="width:${(inLvl / LEVEL_XP) * 100}%"></i></div></div>
        <div class="sub" style="font-size:12px;margin-bottom:4px">${inLvl} / ${LEVEL_XP} XP · racha de pesaje ${st} ${st === 1 ? "día" : "días"}</div>
        ${stat("FUERZA", b.dom == null && b.flex == null ? "Sin test" : `${b.dom ?? "—"} dom · ${b.flex ?? "—"} flex`, fFuerza)}
        ${stat("PESO", b.w ? `${fmt(b.avg ?? b.w)} → ${O.peso} kg` : "Sin pesar", fPeso)}
        ${stat("GRASA", b.bf != null ? `${fmt(b.bf)} % → ${O.grasa} %` : "Sin medidas", fGrasa, "#ffb066")}
        ${stat("MÚSCULO", b.lean != null ? `${fmt(b.lean)} → ${O.magra} kg` : "Sin medidas", fMus, "#3ddc84")}
        ${stat("CARDIO", b.coo ? `${b.coo} / ${O.cooper} m` : "Sin test", fCardio, "#4fb3ff")}
      </div>
    </div>
  </div>
  ${rachasCard()}
  <div class="card">
    <h2>⚖️ Peso de hoy <small>en ayunas</small></h2>
    <div class="weightin"><input id="inPeso" inputmode="decimal" placeholder="${b.w ? fmt(b.w) : "82,9"}" value="${num(d.peso) != null ? String(d.peso).replace(".", ",") : ""}" aria-label="Peso de hoy en kg"><span class="unit">kg</span></div>
    <div class="sub" style="margin-top:8px">${b.avg ? `Tendencia: <b style="color:var(--ink)">${fmt(b.avg)} kg</b> · inicio ${fmt(st0.peso)} kg` : "Pésate al levantarte, después de ir al baño."}</div>
    ${b.avg ? (rt ? `<div class="ritmo" style="color:${rt.color}">● ${rt.kg <= 0 ? "−" : "+"}${fmt(Math.abs(rt.kg), 2)} kg/sem (${fmt(Math.max(0, rt.pct), 1)} %) · ${rt.txt}</div>` : `<div class="sub" style="font-size:12px">El ritmo semanal aparece cuando lleves una semana pesándote (mínimo 3 pesajes).</div>`) : ""}
    ${DB && DB.pctHoy != null ? `<div class="sub" style="font-size:12px;margin-top:4px">Para el debut necesitas bajar un <b style="color:${DB.pctHoy > 1 ? "var(--bad)" : "var(--ink)"}">${fmt(DB.pctHoy, 2)} % por semana</b> (≈ ${fmt(b.avg * DB.pctHoy / 100, 2)} kg/sem).${DB.pctHoy > 1 ? " Es demasiado rápido: habla con Rober de la fecha o la categoría." : ""}</div>` : ""}
    ${saludLinea()}
  </div>
  ${grafPeso()}
  <div class="card">
    <h2>💧 Agua <small>${fmt(agua / 1000)} de ${fmt(O.agua / 1000, 0)} L</small></h2>
    <div class="water">${Array.from({ length: vasos }, (_, i) => `<i class="${i < agua / 250 ? "on" : ""}"></i>`).join("")}</div>
    <div class="row"><button class="btn ghost small" id="aguaMenos">− 250 ml</button><button class="btn small grow" id="aguaMas">+ 250 ml</button></div>
  </div>
  <div class="card">
    <div class="row"><button class="btn ghost grow" id="btnMedidas">📏 Medidas</button><button class="btn ghost grow" id="btnTests">🏁 Tests</button></div>
    <div class="sub" style="margin-top:8px">${b.waist ? `Cintura ${fmt(b.waist)} cm · cuello ${fmt(b.neck)} cm` : "Mide cintura y cuello para calcular tu grasa y tu músculo."}</div>
  </div>
  ${recFCCard()}
  ${fotosCard()}
  <div class="card"><h2>📅 ${cap(MESES[m])}</h2><div class="month">${cells}</div>
    <div class="sub" style="margin-top:8px">Más naranja = más cosas cumplidas ese día.</div></div>
  <div class="card"><h2>🏆 Logros <small>${Object.keys(S.logros).length} / ${LOGROS.length}</small></h2>
    <div class="badges">${LOGROS.map(l => `<div class="badge ${S.logros[l.id] ? "on" : ""}" title="${l.d}"><b>${l.e}</b>${l.n}</div>`).join("")}</div></div>`;

  $("#pTigre").querySelectorAll("[data-graf]").forEach(x => x.onclick = () => { GRAF = x.dataset.graf; renderTigre(); });
  bindCheckin($("#pTigre")); bindFotos($("#pTigre"));
  const inP = $("#inPeso");
  inP.onchange = () => {
    const v = parseNum(inP.value);
    if (inP.value.trim() === "") { delete day(t).peso; save(t); return renderAll(); }
    if (v == null || v < 30 || v > 250) { toast("Escribe el peso en kg, por ejemplo 82,9"); return; }
    day(t).peso = Math.round(v * 10) / 10; save(t); checkLogros(); toast("Peso guardado"); renderAll();
  };
  $("#aguaMas").onclick = () => { day(t).agua = Math.min(8000, (d.agua || 0) + 250); save(t); checkLogros(); renderAll(); };
  $("#aguaMenos").onclick = () => { day(t).agua = Math.max(0, (d.agua || 0) - 250); save(t); renderAll(); };
  $("#btnMedidas").onclick = () => formSheet("Medidas de hoy", "medidas", [
    ["cintura", "Cintura (ombligo)", "cm"], ["cuello", "Cuello", "cm"], ["cintura_estrecha", "Cintura estrecha", "cm"], ["cadera", "Cadera", "cm"],
    ["pecho", "Pecho", "cm"], ["brazo", "Brazo relajado", "cm"], ["muslo", "Muslo", "cm"], ["gemelo", "Gemelo", "cm"]], "Cinta horizontal, sin apretar. Cintura y peso, mejor en ayunas.");
  $("#btnTests").onclick = () => formSheet("Test de marcas", "tests", [
    ["dominadas", "Dominadas limpias", "rep"], ["flexiones", "Flexiones seguidas", "rep"], ["plancha", "Plancha", "s"], ["salto", "Salto horizontal", "cm"], ["cooper", "Cooper (12 min)", "m"], ["fcFin", "FC al acabar 3 min de saco a tope", "ppm"], ["fc1", "FC 1 minuto después", "ppm"]], "Una vez al mes, mismo día y hora. Las dos últimas, con la banda puesta.");
}
// ---------- Pulsómetro (Polar H10 → Polar Flow → aquí) ----------
const ZONAS = [[90, "Máximo", "var(--bad)"], [80, "Duro", "var(--acc)"], [70, "Moderado", "var(--ok)"], [60, "Suave", "var(--water)"], [0, "Muy suave", "var(--gray)"]];
function fcMax() {
  let m = Math.round(208 - 0.7 * PLAN.perfil.edad); // Tanaka, hasta que registres una máxima mayor
  for (const k of sortedDays()) for (const h of [peek(k).boxeoHR, peek(k).gymHR]) if (h && num(h.fcx) > m) m = h.fcx;
  return m;
}
function pesoEn(k) { const l = latest("peso", null, k); return l ? l.v : (num(startOf("peso", null, null)) || 80); }
function hrInfo(h, k) {
  if (!h || !num(h.min)) return null;
  const w = pesoEn(k), edad = PLAN.perfil.edad, min = h.min;
  const est = num(h.fcm) ? min * (-55.0969 + 0.6309 * h.fcm + 0.1988 * w + 0.2017 * edad) / 4.184 : null; // Keytel 2005, hombres
  const total = num(h.kcal) ?? est;
  const reposo = (10 * w + 6.25 * PLAN.perfil.altura - 5 * edad + 5) * 1.2 / 1440 * min;
  const pct = num(h.fcm) ? Math.round(h.fcm / fcMax() * 100) : null;
  const z = pct != null ? ZONAS.find(x => pct >= x[0]) : null;
  return { min, total, neto: total != null ? Math.max(0, total - reposo) : null, estimada: num(h.kcal) == null, pct, zona: z };
}
function hrBlock(key, k, title) {
  const i = hrInfo(peek(k)[key], k), h = peek(k)[key] || {};
  const res = i ? `<div class="hrsum">
      <span>⏱ <b>${Math.round(i.min)}</b> min</span>${num(h.fcm) ? `<span>❤️ <b>${h.fcm}</b> media</span>` : ""}${num(h.fcx) ? `<span>⬆️ <b>${h.fcx}</b> máx</span>` : ""}
      ${i.total != null ? `<span>🔥 <b>${Math.round(i.total)}</b> kcal${i.estimada ? "*" : ""}</span>` : ""}</div>
      ${i.zona ? `<div class="zona"><i style="width:${Math.min(100, i.pct)}%;background:${i.zona[2]}"></i></div><div class="sub">Esfuerzo medio: <b style="color:${i.zona[2]}">${i.zona[1]}</b> · ${i.pct} % de tu FC máxima (${fcMax()})${i.estimada && i.total != null ? " · *kcal calculadas con tus pulsaciones" : ""}</div>` : ""}
      ${h.zonas ? `<div style="margin-top:6px">${curvaHTML(h.curva)}${zonasHTML(h.zonas)}</div>` : ""}` : "";
  return `<div class="hrbox">${res}<div class="row" style="gap:6px"><button class="btn ghost grow small" data-hr="${key}" data-hrt="${title}">⌚ ${i ? "Editar" : "A mano"}</button><button class="btn ghost grow small" data-hrimp="${key}">📂 De Polar</button></div></div>`;
}
// Media de kcal netas (las que suman al gasto de un día sin entreno) de tus sesiones medidas
function kcalMedidas(key) {
  const v = []; for (const k of sortedDays().reverse()) { const i = hrInfo(peek(k)[key], k); if (i && i.neto != null) v.push(i.neto); if (v.length >= 10) break; }
  return v.length ? { media: v.reduce((a, b) => a + b, 0) / v.length, n: v.length } : null;
}

// ---------- Gráfica de bajada de peso ----------
let GRAF = "3m"; // "3m" = 3 meses · "meta" = hasta llegar a 65 kg
function pesoInicio() {
  const ks = sortedDays().filter(k => num(peek(k).peso) != null);
  const k = ks.find(x => x >= PLAN.inicio.fecha) || ks[0];
  return k ? { k, w: num(peek(k).peso) } : null;
}
// Simula día a día: gasto (Mifflin × 1,2 + boxeo + pesas) menos lo que se come
function proyecta(w0, k0, dias, malo, boxK = PLAN.proyeccion.boxeoKcal, gymK = PLAN.proyeccion.gymKcal) {
  const P = PLAN.proyeccion, pf = PLAN.perfil, O = PLAN.objetivos, out = [w0];
  let w = w0, k = k0;
  for (let i = 0; i < dias; i++) {
    const dow = dateOf(k).getDay(), entreno = dow >= 1 && dow <= 5;
    const gym = dow >= 1 && dow <= 3 || (dow === 5 && weekNum(k) >= 4);
    const gasto = (10 * w + 6.25 * pf.altura - 5 * pf.edad + 5) * 1.2 + (entreno ? boxK : 0) + (gym ? gymK : 0);
    let come = entreno ? O.kcalEntreno : O.kcalDescanso;
    if (malo && !entreno) come += P.findeMalExtra;
    else if (!malo && dow === 6) come += P.comidaLibreExtra;
    w -= (gasto - come) / P.kcalPorKg;
    out.push(w); k = addDays(k, 1);
  }
  return out;
}
function grafPeso() {
  const ini = pesoInicio(), O = PLAN.objetivos, D = debut();
  if (!ini) return `<div class="card"><h2>📉 Bajada de peso</h2><div class="sub">Pésate en ayunas y aquí aparecerá tu gráfica: tu plan hasta el debut, la línea de hacerlo mal y la tuya.</div></div>`;
  const mB = kcalMedidas("boxeoHR"), mG = kcalMedidas("gymHR");
  const boxK = mB ? mB.media : PLAN.proyeccion.boxeoKcal, gymK = mG ? mG.media : PLAN.proyeccion.gymKcal;
  const diaDebut = Math.round((dateOf(PLAN.debut.fecha) - dateOf(ini.k)) / 864e5);
  const dias = GRAF === "meta" ? Math.max(91, Math.ceil((diaDebut + 7) / 7) * 7) : 91;
  const plan = Array.from({ length: dias + 1 }, (_, i) => D ? D.curva(addDays(ini.k, i)) : ini.w);
  const mal = proyecta(ini.w, ini.k, Math.max(dias, diaDebut), true, boxK, gymK);
  const Tn = tendencias(), real = [], tend = [];
  for (let i = 0; i <= dias; i++) { const k = addDays(ini.k, i), w = num(peek(k).peso); if (w != null) real.push([i, w]); if (Tn[k] != null) tend.push([i, Tn[k]]); }
  const hoyI = Math.round((dateOf(TODAY()) - dateOf(ini.k)) / 864e5);
  const vals = [...plan, ...mal.slice(0, dias + 1), ...real.map(r => r[1]), O.peso].filter(isFinite);
  const yMin = Math.floor(Math.min(...vals) - 0.5), yMax = Math.ceil(Math.max(...vals) + 0.5);
  const W = 340, H = 210, L = 30, R = 8, T = 10, B = 24;
  const X = i => L + (i / dias) * (W - L - R), Y = w => T + (yMax - w) / (yMax - yMin) * (H - T - B);
  const line = arr => arr.map((w, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(w).toFixed(1)}`).join("");
  const pts = arr => arr.map(([i, w], n) => `${n ? "L" : "M"}${X(i).toFixed(1)},${Y(w).toFixed(1)}`).join("");
  const paso = Math.max(1, Math.ceil((yMax - yMin) / 5));
  let ejes = "";
  for (let v = yMax; v >= yMin; v -= paso) ejes += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-width="1"/><text x="${L - 5}" y="${Y(v) + 3.5}" text-anchor="end" font-size="10" fill="var(--muted)">${v}</text>`;
  const nT = 4;
  for (let j = 0; j <= nT; j++) { const i = Math.round(j * dias / nT), d = dateOf(addDays(ini.k, i)); ejes += `<text x="${X(i)}" y="${H - 7}" text-anchor="${j === 0 ? "start" : j === nT ? "end" : "middle"}" font-size="10" fill="var(--muted)">${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}</text>`; }
  const meta = O.peso >= yMin && O.peso <= yMax ? `<line x1="${L}" x2="${W - R}" y1="${Y(O.peso)}" y2="${Y(O.peso)}" stroke="var(--acc2)" stroke-width="1" stroke-dasharray="2 3"/><text x="${W - R}" y="${Y(O.peso) - 4}" text-anchor="end" font-size="10" fill="var(--acc2)">${O.peso} kg</text>` : "";
  const hoy = hoyI >= 0 && hoyI <= dias ? `<line x1="${X(hoyI)}" x2="${X(hoyI)}" y1="${T}" y2="${H - B}" stroke="var(--gray)" stroke-width="1" stroke-dasharray="1 3"/>` : "";
  const deb = diaDebut <= dias ? `<line x1="${X(diaDebut)}" x2="${X(diaDebut)}" y1="${T}" y2="${H - B}" stroke="var(--acc2)" stroke-width="1.5"/><text x="${X(diaDebut) - 3}" y="${T + 9}" text-anchor="end" font-size="10" fill="var(--acc2)">🥊 Debut</text>` : "";
  const tendP = tend.length > 1 ? `<path d="${pts(tend)}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>` : "";
  const dots = real.map(([i, w]) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(w).toFixed(1)}" r="2.6" fill="none" stroke="var(--acc)" stroke-width="1.3"/>`).join("");
  // Lectura de hoy (con la tendencia, no con el peso suelto)
  // Comparo la media de tus últimos 7 días con el plan de hace 3 días (el centro de esa semana): sin el retraso de la tendencia
  const ut = tend.length ? tend[tend.length - 1] : null, ur = real.length ? real[real.length - 1] : null;
  let txt = "Tu primer peso es el punto de partida de las líneas.";
  if (ur && ur[0] >= 7) {
    const m7 = weekAvg(addDays(ini.k, ur[0])), ref = plan[Math.min(Math.max(0, ur[0] - 3), plan.length - 1)], dif = m7 - ref;
    txt = Math.abs(dif) < 0.3 ? `Vas <b style="color:var(--ok)">clavado al plan</b> del debut.`
      : dif < 0 ? `Vas <b style="color:var(--ok)">${fmt(-dif)} kg por delante</b> del plan del debut.`
      : `Vas <b style="color:var(--bad)">${fmt(dif)} kg por detrás</b> del plan (tu media de 7 días es ${fmt(m7)} kg y el plan marcaba ${fmt(ref)}).`;
  } else if (ur && ur[0] > 0) txt = "En cuanto lleves una semana de pesajes te digo si vas por delante o por detrás del plan.";
  const rt = ritmo(); let proy = "";
  if (rt && rt.pct > 0 && ut) { const sem = Math.log(O.peso / ut[1]) / Math.log(1 - rt.pct / 100); if (isFinite(sem) && sem > 0 && sem < 200) proy = ` A tu ritmo actual llegarías a ${O.peso} kg hacia el <b style="color:var(--ink)">${nice(addDays(TODAY(), Math.round(sem * 7)))}</b>.`; }
  const fd = dateOf(PLAN.debut.fecha);
  return `<div class="card">
    <h2>📉 Bajada de peso <small>debut ${fd.getDate()} ${MESES[fd.getMonth()].slice(0, 3)} ${fd.getFullYear()}</small></h2>
    <div class="seg" style="margin:2px 0 8px"><button class="yes ${GRAF === "3m" ? "on" : ""}" data-graf="3m">3 meses</button><button class="yes ${GRAF === "meta" ? "on" : ""}" data-graf="meta">Hasta el debut</button></div>
    <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Gráfica de peso: plan hasta el debut, hacerlo mal y tus registros">
      ${ejes}${meta}${hoy}${deb}
      <path d="${line(mal.slice(0, dias + 1))}" fill="none" stroke="var(--bad)" stroke-width="2" stroke-dasharray="5 4"/>
      <path d="${line(plan)}" fill="none" stroke="var(--ok)" stroke-width="2" stroke-dasharray="5 4"/>
      ${dots}${tendP}
    </svg>
    <div class="legend"><span><i style="background:var(--ok)"></i>Plan hasta el debut</span><span><i style="background:var(--bad)"></i>Fines de semana mal</span><span><i style="background:var(--acc)"></i>Tu tendencia (○ pesajes)</span></div>
    <div class="sub" style="margin-top:8px">${txt}${proy} ${D ? `El plan te deja en ${O.peso} kg dos semanas antes del debut, bajando un ${fmt(D.pctReq, 2)} % por semana.` : ""} ${mal[Math.min(diaDebut, mal.length - 1)] > O.peso + 0.5 ? `Comiendo mal los findes, el día del debut estarías en <b style="color:var(--bad)">${fmt(mal[Math.min(diaDebut, mal.length - 1)])} kg</b>.` : `Con las kcal que marca tu pulsómetro, la línea roja sale optimista: fíate de tu tendencia real.`}</div>
    <div class="sub" style="margin-top:6px;font-size:12px">${mB ? `🥊 Boxeo: <b style="color:var(--ink)">${Math.round(boxK)} kcal</b> extra por sesión (${mB.n === 1 ? "tu primera sesión medida" : `media de tus ${mB.n} sesiones medidas`})` : `🥊 Boxeo: ${boxK} kcal por sesión (estimado; mide con el pulsómetro para afinarlo)`}${mG ? ` · 🏋️ Pesas: <b style="color:var(--ink)">${Math.round(gymK)} kcal</b> (${mG.n === 1 ? "1 sesión medida" : `${mG.n} sesiones medidas`})` : ""}</div>
  </div>`;
}
function formSheet(title, key, fields, hint, t = TODAY(), after) {
  const cur = peek(t)[key] || {};
  openSheet(`<h3>${title}</h3><div class="sub" style="margin-bottom:8px">${hint}</div>
    ${fields.map(([id, lab, u]) => `<div class="field"><label for="f_${id}">${lab} <span class="muted">${u}</span></label><input id="f_${id}" inputmode="decimal" value="${cur[id] != null ? String(cur[id]).replace(".", ",") : ""}"></div>`).join("")}
    <div class="row" style="margin-top:14px"><button class="btn ghost grow" id="fCancel">Cancelar</button><button class="btn grow" id="fSave">Guardar</button></div>`, root => {
    root.querySelector("#fCancel").onclick = closeSheet;
    root.querySelector("#fSave").onclick = () => {
      const o = {};
      for (const [id] of fields) { const v = parseNum(root.querySelector("#f_" + id).value); if (v != null) o[id] = v; }
      const prev = peek(t)[key] || {}, keep = {};
      for (const x of Object.keys(prev)) if (!fields.some(f => f[0] === x)) keep[x] = prev[x];
      if (Object.keys(o).length) day(t)[key] = { ...keep, ...o }; else if (Object.keys(keep).length) day(t)[key] = keep; else delete day(t)[key];
      if (after) after(o);
      save(t); checkLogros(); closeSheet(); toast("Guardado"); renderAll();
    };
  });
}

// =====================================================================
//  PESTAÑA 2 · DIETA
// =====================================================================
function ring(frac, color) {
  const r = 48, c = 2 * Math.PI * r;
  return `<svg width="110" height="110" viewBox="0 0 110 110"><circle cx="55" cy="55" r="${r}" stroke="var(--card2)" stroke-width="10" fill="none"/><circle cx="55" cy="55" r="${r}" stroke="${color}" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - clamp01(frac))}"/></svg>`;
}
function foodCard({ food, q }) {
  const f = FOODS[food], m = itemMacros({ food, q });
  const qty = f.per === "g" ? `${q} g` : q === 1 ? "1" : `${q}`;
  return `<div class="food"><b>${f.e}</b><span>${esc(f.n)}</span><em>${qty}</em><i>${Math.round(m.k)} kcal · ${fmt(m.p, 0)} g prot</i></div>`;
}
function renderDieta() {
  const k = SEL, plan = planOf(k), tpl = DAY_TEMPLATES[plan.tipo], d = peek(k), meals = d.meals || {}, n = dayNutrition(k);
  const left = n.target - n.eaten.k;
  const col = n.over ? "var(--bad)" : n.ok ? "var(--ok)" : "var(--acc)";
  let html = weekStrip("dieta") + `
  <div class="daytitle"><h3>${cap(nice(k))}</h3><button class="pill toggle" id="tipoBtn">${plan.tipo === "entreno" ? "🥊 Entreno" : "😴 Descanso"}</button></div>
  <div class="row" style="gap:8px;margin:8px 0 0"><button class="btn grow" id="siempre">⚡ ${tpl.comidas.filter(m => !m.optional).every(m => (meals[m.id] || {}).done) ? "Desmarcar lo de siempre" : "Lo de siempre"}</button><button class="btn ghost" id="compra">🛒 Compra</button></div>
  <div class="card"><div class="sum"><div class="ring">${ring(n.eaten.k / n.target, col)}<div class="c"><div><b>${Math.round(n.eaten.k)}</b><span>de ${n.target} kcal</span></div></div></div>
    <div><div style="font-weight:800;font-size:17px;color:${col}">${n.over ? `Te pasas ${Math.round(-left)} kcal` : n.ok ? "Día cumplido ✓" : left >= 0 ? `Quedan ${Math.round(left)} kcal` : ""}</div>
      ${macroBar("Proteína", n.eaten.p, PLAN.objetivos.proteina, "g", "#3ddc84")}
      ${macroBar("Hidratos", n.eaten.c, n.planned.c || 1, "g", "#ffb066")}
      ${macroBar("Grasa", n.eaten.f, n.planned.f || 1, "g", "#4fb3ff")}
    </div></div>
    <div class="sub" style="margin-top:8px">${n.done} de ${n.need} comidas marcadas · plan del día ${Math.round(n.planned.k)} kcal${dateOf(k).getDay() === 6 ? ` · incluye ${PLAN.objetivos.sabadoExtra} kcal de sábado` : ""}</div></div>
    ${presupuestoCard(k)}${findeCard(k)}`;
  for (const m of tpl.comidas) {
    const st = meals[m.id] || {}, opts = mealOptions(m), ch = mealChoice(k, m);
    const libre = m.id === "cena" && plan.libre && st.libre;
    const items = mealItems(k, m, plan), mac = items.map(itemMacros).reduce(addM, ZERO);
    const sparr = m.sparring && plan.sparring;
    html += `<div class="meal ${st.done ? "done" : ""} ${m.optional ? "optional" : ""}" data-meal="${m.id}">
      <div class="mh"><div class="em">${m.e}</div><div class="grow mt">${m.n}${m.optional ? ' <span class="muted" style="font-weight:500;font-size:12px">· opcional</span>' : ""}<small>${m.hora} · ${Math.round(mac.k)} kcal · ${fmt(mac.p, 0)} g prot</small></div>
        <button class="check ${st.done ? "on" : ""}" data-check="${m.id}" aria-label="${st.done ? "Comido" : "Marcar como comido"}">${st.done ? "✓" : ""}</button></div>
      ${opts.length > 1 || (m.id === "cena" && plan.libre) ? `<div class="opts">${opts.map(o => `<button class="opt ${!libre && o.id === ch.id ? "on" : ""}" data-opt="${m.id}|${o.id}">${esc(o.n)}</button>`).join("")}${m.id === "cena" && plan.libre ? `<button class="opt ${libre ? "on" : ""}" data-libre="1">🍔 Comida libre</button>` : ""}</div>` : ""}
      <div class="items">${items.map(foodCard).join("")}</div>
      ${libre || m.optional ? "" : `<div class="mult">${[[0.75, "×¾"], [1, "×1"], [1.25, "×1¼"], [1.5, "×1½"]].map(([v, l]) => `<button class="${(st.x || 1) === v ? "on" : ""}" data-mult="${m.id}|${v}">${l}</button>`).join("")}</div>`}
      ${sparr ? `<div class="mealfoot">🌴 Hoy hay sparring: añade 1-2 dátiles</div>` : ""}
    </div>`;
  }
  const extras = d.extra || [];
  html += `<div class="card"><h2>➕ Otras cosas que he comido</h2>
    ${extras.length ? extras.map((x, i) => `<div class="extra"><div class="grow">${esc(x.n)}<div class="sub">${Math.round(x.k)} kcal${x.p ? ` · ${x.p} g prot` : ""}</div></div><button class="btn ghost small" data-delx="${i}">Quitar</button></div>`).join("") : `<div class="sub">Lo que comas fuera del plan, apúntalo aquí. Sobre todo el fin de semana.</div>`}
    ${misProductos(k)}
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn ghost grow" id="addExtra">Añadir</button><button class="btn ghost grow" id="scan">📷 Escanear</button></div></div>
    ${antojosCard(k)}`;
  $("#pDieta").innerHTML = html;
  const root = $("#pDieta"); bindWeek(root);
  root.querySelectorAll("[data-check]").forEach(b => b.onclick = () => {
    const m = day(k).meals = day(k).meals || {}; const s = m[b.dataset.check] = m[b.dataset.check] || {};
    s.done = !s.done; save(k); checkLogros(); renderAll();
  });
  root.querySelectorAll("[data-opt]").forEach(b => b.onclick = () => {
    const [mid, oid] = b.dataset.opt.split("|"); const m = day(k).meals = day(k).meals || {}; const s = m[mid] = m[mid] || {};
    s.opt = oid; delete s.libre; save(k); renderAll();
  });
  root.querySelectorAll("[data-libre]").forEach(b => b.onclick = () => {
    const m = day(k).meals = day(k).meals || {}; const s = m.cena = m.cena || {}; s.libre = !s.libre; save(k); renderAll();
  });
  root.querySelectorAll("[data-delx]").forEach(b => b.onclick = () => { day(k).extra.splice(+b.dataset.delx, 1); save(k); renderAll(); });
  root.querySelectorAll("[data-mult]").forEach(b => b.onclick = () => {
    const [mid, v] = b.dataset.mult.split("|"); const m = day(k).meals = day(k).meals || {}; const s = m[mid] = m[mid] || {};
    if (+v === 1) delete s.x; else s.x = +v; save(k); renderAll();
  });
  root.querySelectorAll("[data-prod]").forEach(b => b.onclick = () => {
    const p = S.productos[+b.dataset.prod];
    openSheet(`<h3>${esc(p.n)}</h3><div class="sub">${Math.round(p.k100)} kcal y ${fmt(p.p100, 1)} g de proteína por 100 g</div>
      <div class="field"><label for="pG">¿Cuántos gramos?</label><input id="pG" inputmode="decimal" placeholder="g"></div>
      <div class="row" style="margin-top:14px"><button class="btn ghost grow" id="pC">Cancelar</button><button class="btn grow" id="pA">Añadir</button></div>`, r => {
      r.querySelector("#pC").onclick = closeSheet;
      r.querySelector("#pA").onclick = () => { const q = parseNum(r.querySelector("#pG").value); if (!q) return toast("Pon los gramos");
        (day(k).extra = day(k).extra || []).push({ n: `${p.n} (${Math.round(q)} g)`.slice(0, 80), k: Math.round(p.k100 * q / 100), p: Math.round(p.p100 * q / 10) / 10 }); save(k); closeSheet(); renderAll(); };
    });
  });
  $("#siempre").onclick = () => {
    const req = tpl.comidas.filter(m => !m.optional), all = req.every(m => (meals[m.id] || {}).done), M = day(k).meals = day(k).meals || {};
    req.forEach(m => { const s = M[m.id] = M[m.id] || {}; s.done = !all; });
    save(k); checkLogros(); toast(all ? "Desmarcado" : "Desayuno, comida y cena marcados"); renderAll();
  };
  $("#compra").onclick = abrirCompra;
  $("#scan").onclick = () => abrirEscaner(k);
  bindFinde(root); bindAntojos(root, k);
  $("#tipoBtn").onclick = () => {
    const base = SEMANA[dateOf(k).getDay()].tipo, cur = planOf(k).tipo, next = cur === "entreno" ? "descanso" : "entreno";
    if (next === base) delete day(k).tipo; else day(k).tipo = next; save(k); renderAll();
  };
  $("#addExtra").onclick = () => openSheet(`<h3>Añadir comida</h3><div class="sub" style="margin-bottom:8px">Una estimación vale. Mejor apuntarlo que no.</div>
    <div class="field"><input class="wide" id="xN" placeholder="Qué ha sido (p. ej. 2 porciones de pizza)"></div>
    <div class="field"><label for="xK">Calorías</label><input id="xK" inputmode="decimal" placeholder="kcal"></div>
    <div class="field"><label for="xP">Proteína <span class="muted">opcional</span></label><input id="xP" inputmode="decimal" placeholder="g"></div>
    <div class="row" style="margin-top:14px"><button class="btn ghost grow" id="xC">Cancelar</button><button class="btn grow" id="xS">Añadir</button></div>`, r => {
      r.querySelector("#xC").onclick = closeSheet;
      r.querySelector("#xS").onclick = () => {
        const nm = r.querySelector("#xN").value.trim(), kc = parseNum(r.querySelector("#xK").value), pr = parseNum(r.querySelector("#xP").value);
        if (!nm || kc == null) return toast("Pon qué es y sus calorías");
        (day(k).extra = day(k).extra || []).push({ n: nm.slice(0, 80), k: kc, p: pr || 0 }); save(k); closeSheet(); renderAll();
      };
    });
}
function macroBar(lab, v, goal, u, color) {
  return `<div class="macro"><div class="lab"><span>${lab}</span><span><b>${Math.round(v)}</b> / ${Math.round(goal)} ${u}</span></div><div class="bar"><i style="width:${Math.round(clamp01(v / goal) * 100)}%;background:${color}"></i></div></div>`;
}

// =====================================================================
//  PESTAÑA 3 · BOXEO Y PESAS
// =====================================================================
function renderEntreno() {
  const k = SEL, plan = planOf(k), d = peek(k), g = d.gym || {}, ses = plan.gym ? GYM.sesiones[plan.gym] : null;
  const firstWeeks = weekNum(k) <= 2;
  let html = weekStrip("entreno") + `<div class="daytitle"><h3>${cap(nice(k))}</h3></div>
    <div class="row" style="margin:8px 2px 0;gap:6px;flex-wrap:wrap">
      ${plan.boxeo ? `<span class="pill">🥊 Boxeo${plan.sparring ? " + sparring" : ""}</span>` : `<span class="pill">😴 Sin boxeo</span>`}
      ${ses ? `<span class="pill">${ses.e} ${ses.n}</span>` : plan.gymBloqueado ? `<span class="pill">🔒 Torso desde la semana ${plan.gymBloqueado}</span>` : `<span class="pill">Sin pesas</span>`}
      <span class="pill">Semana ${Math.max(1, weekNum(k))}</span></div>`;
  if (plan.boxeo) {
    html += `<div class="card"><h2>🥊 Boxeo <small>${BOXEO.hora}</small></h2>
      <div class="blocks">${BOXEO.bloques.map(b => `<div class="blk"><b>${b.e}</b><strong>${b.n}</strong><span>${b.min} min · ${b.d}</span></div>`).join("")}</div>
      ${plan.sparring ? `<div class="warn">${BOXEO.sparring.e} <b>${BOXEO.sparring.n}.</b> ${BOXEO.sparring.d}</div>` : ""}
      <div class="sub" style="margin-top:8px">El contenido lo marca Rober cada día.</div>
      <div class="seg"><button class="yes ${d.boxeo === true ? "on" : ""}" data-box="1">✓ He ido</button><button class="no ${d.boxeo === false ? "on" : ""}" data-box="0">✗ No he ido</button></div>
      ${hrBlock("boxeoHR", k, "Boxeo")}
      ${rpeBlock("boxeo", k)}
      ${diarioBlock(k, plan)}</div>`;
  } else {
    html += `<div class="card"><h2>😴 Descanso de boxeo</h2><div class="sub">Camina 45-60 minutos y llega a tus pasos. El fin de semana se gana en la cocina.</div></div>`;
  }
  if (ses) {
    const done = ses.ej.filter(e => (g.ex || {})[e.id] && (g.ex[e.id].sets || []).filter(Boolean).length >= setsFor(e, firstWeeks)).length;
    html += `<div class="card" style="padding-bottom:10px"><h2>${ses.e} Pesas · ${ses.n} <small>${done} / ${ses.ej.length}</small></h2>
      <div class="seg" style="margin:4px 0 10px"><button class="yes ${g.done === true ? "on" : ""}" data-gym="1">✓ He ido</button><button class="no ${g.done === false ? "on" : ""}" data-gym="0">✗ No he ido</button></div>
      ${hrBlock("gymHR", k, "Pesas")}
      ${rpeBlock("pesas", k)}
      ${firstWeeks ? `<div class="sub">Semanas 1-2: solo 2 series por ejercicio.</div>` : ""}
      <ul class="rules">${GYM.reglas.slice(1).map(r => `<li>${r}</li>`).join("")}</ul></div>
      <div class="carousel" id="car">${ses.ej.map((e, i) => exCard(e, i, ses.ej.length, g, firstWeeks)).join("")}</div>
      <div class="dotsnav" id="carDots">${ses.ej.map((e, i) => { const ok = ((g.ex || {})[e.id] || {}).sets?.filter(Boolean).length >= setsFor(e, firstWeeks); return `<i class="${ok ? "ok" : i === 0 ? "on" : ""}"></i>`; }).join("")}</div>
      `;
  } else if (plan.gymBloqueado) {
    html += `<div class="card"><h2>🔒 Torso</h2><div class="sub">Se activa en la semana ${plan.gymBloqueado}, cuando ya aguantes bien 3 días de pesas.</div></div>`;
  }
  html += cargaCard(k);
  $("#pEntreno").innerHTML = html;
  const root = $("#pEntreno"); bindWeek(root);
  root.querySelectorAll("[data-box]").forEach(b => b.onclick = () => {
    const v = b.dataset.box === "1"; day(k).boxeo = d.boxeo === v ? undefined : v; if (day(k).boxeo === undefined) delete day(k).boxeo;
    save(k); checkLogros(); if (v && day(k).boxeo) toast("🥊 +30 XP"); renderAll();
  });
  root.querySelectorAll("[data-hr]").forEach(b => b.onclick = () => {
    const key = b.dataset.hr;
    formSheet(`⌚ Pulsómetro · ${b.dataset.hrt}`, key, [["min", "Duración", "min"], ["fcm", "FC media", "ppm"], ["fcx", "FC máxima", "ppm"], ["kcal", "Calorías", "kcal"]],
      "Cópialos del resumen del entreno en Polar Flow. Si dejas las calorías vacías, las calculo con tus pulsaciones.", k, o => {
        if (!Object.keys(o).length) return;
        if (key === "boxeoHR" && day(k).boxeo !== true) day(k).boxeo = true;
        if (key === "gymHR") { const G = day(k).gym = day(k).gym || {}; if (G.done !== true) G.done = true; }
      });
  });
  root.querySelectorAll("[data-hrimp]").forEach(b => b.onclick = () => importarPolar(k, b.dataset.hrimp));
  root.querySelectorAll("[data-rpe]").forEach(b => b.onclick = () => {
    const [t, v] = b.dataset.rpe.split("|"), R = day(k).rpe = day(k).rpe || {};
    if (R[t] === +v) delete R[t]; else R[t] = +v;
    if (t === "boxeo" && R[t] != null && day(k).boxeo !== true) day(k).boxeo = true;
    if (t === "pesas" && R[t] != null) { const G = day(k).gym = day(k).gym || {}; if (G.done !== true) G.done = true; }
    save(k); renderAll();
  });
  root.querySelectorAll("[data-diario]").forEach(b => b.onclick = () => abrirDiario(k));
  if (!ses) return;
  root.querySelectorAll("[data-set]").forEach(b => b.onclick = () => {
    const [eid, i] = b.dataset.set.split("|"); const G = day(k).gym = day(k).gym || {}; G.ex = G.ex || {};
    const E = G.ex[eid] = G.ex[eid] || { sets: [] }; E.sets[+i] = !E.sets[+i];
    const ej = ses.ej.find(x => x.id === eid);
    if (E.sets[+i] && E.sets.filter(Boolean).length < setsFor(ej, firstWeeks)) descanso(eid);
    const all = ses.ej.every(e => ((G.ex[e.id] || {}).sets || []).filter(Boolean).length >= setsFor(e, firstWeeks));
    if (all && !G.done) { G.done = true; toast("🏋️ Sesión completada · +30 XP"); }
    save(k); checkLogros(); const sc = $("#car").scrollLeft; renderAll(); $("#car").scrollLeft = sc;
  });
  root.querySelectorAll("[data-kg]").forEach(inp => inp.onchange = () => {
    const G = day(k).gym = day(k).gym || {}; G.ex = G.ex || {}; const E = G.ex[inp.dataset.kg] = G.ex[inp.dataset.kg] || { sets: [] };
    const v = parseNum(inp.value); if (v == null) delete E.kg; else E.kg = v;
    const rec = record(inp.dataset.kg, k); if (v != null && rec != null && v > rec) toast(`🏆 ¡Récord! Antes ${fmt(rec, rec % 1 ? 1 : 0)} kg`);
    save(k);
  });
  root.querySelectorAll("[data-top]").forEach(b => b.onclick = () => {
    const [eid, v] = b.dataset.top.split("|"), E = ((day(k).gym || {}).ex || {})[eid]; if (!E) return;
    if (E.top === (v === "1")) delete E.top; else E.top = v === "1";
    save(k); const sc = $("#car").scrollLeft; renderAll(); $("#car").scrollLeft = sc;
  });
  root.querySelectorAll("[data-gym]").forEach(b => b.onclick = () => {
    const v = b.dataset.gym === "1", G = day(k).gym = day(k).gym || {};
    if (G.done === v) delete G.done; else G.done = v;
    save(k); checkLogros(); if (G.done === true) toast("🏋️ +30 XP"); renderAll();
  });
  const car = $("#car"), dots = [...$("#carDots").children];
  car.addEventListener("scroll", () => {
    const i = Math.round(car.scrollLeft / (car.firstElementChild.offsetWidth + 12));
    dots.forEach((x, j) => x.classList.toggle("on", j === i && !x.classList.contains("ok")));
  }, { passive: true });
}
const setsFor = (e, first) => (first ? Math.min(2, e.s) : e.s);
function lastKg(eid, beforeK) {
  for (const k of sortedDays().reverse()) { if (k >= beforeK) continue; const v = ((S.days[k].gym || {}).ex || {})[eid]; if (v && num(v.kg) != null) return { kg: v.kg, k }; }
  return null;
}
function exCard(e, i, total, g, first) {
  const E = (g.ex || {})[e.id] || { sets: [] }, n = setsFor(e, first), done = E.sets.filter(Boolean).length >= n;
  const prev = lastKg(e.id, SEL), pg = progresion(e, SEL);
  return `<div class="ex ${done ? "done" : ""}"><div class="num">${i + 1} de ${total}${pg.rec != null ? ` · 🏆 ${fmt(pg.rec, pg.rec % 1 ? 1 : 0)} kg` : ""}</div><h4>${esc(e.n)}</h4><div class="musc">${e.musc}</div>
    ${Pose.svg(e.pose)}
    <div class="row"><span class="pill">${n} × ${e.r}</span>${prev ? `<span class="sub">Última vez: ${fmt(prev.kg, prev.kg % 1 ? 1 : 0)} kg</span>` : ""}</div>
    ${pg.sug}
    <p>${e.d}</p>
    <div class="sets">${Array.from({ length: n }, (_, j) => `<button class="set ${E.sets[j] ? "on" : ""}" data-set="${e.id}|${j}" aria-label="Serie ${j + 1}">${E.sets[j] ? "✓" : j + 1}</button>`).join("")}</div>
    ${topBlock(e, E, n)}
    <div class="kg"><input data-kg="${e.id}" inputmode="decimal" placeholder="${prev ? fmt(prev.kg, prev.kg % 1 ? 1 : 0) : "—"}" value="${num(E.kg) != null ? String(E.kg).replace(".", ",") : ""}" aria-label="Peso usado en kg"><span class="sub">kg usados</span></div>
  </div>`;
}

// =====================================================================
//  SINCRONIZACIÓN CON GOOGLE SHEETS
// =====================================================================
function setSync(state, txt) { const el = $("#sync"); el.className = "sync " + state; $("#synctxt").textContent = txt; }
function flat(k) {
  const d = peek(k), n = dayNutrition(k), p = planOf(k), m = d.medidas || {}, t = d.tests || {};
  return {
    fecha: k, peso: d.peso ?? "", agua_ml: d.agua ?? "", kcal: Math.round(n.eaten.k), proteina_g: Math.round(n.eaten.p),
    objetivo_kcal: n.target, tipo_dia: p.tipo, comidas: `${n.done}/${n.need}`, dieta_ok: n.ok ? "sí" : n.any ? "no" : "",
    extras: (d.extra || []).map(x => `${x.n} (${Math.round(x.k)} kcal)`).join("; "),
    boxeo: d.boxeo === true ? "sí" : d.boxeo === false ? "no" : "", pesas: (d.gym || {}).done === true ? `sí (${p.gym || "-"})` : (d.gym || {}).done === false ? "no" : "",
    cintura: m.cintura ?? "", cuello: m.cuello ?? "", cadera: m.cadera ?? "", pecho: m.pecho ?? "", brazo: m.brazo ?? "", muslo: m.muslo ?? "", gemelo: m.gemelo ?? "",
    dominadas: t.dominadas ?? "", flexiones: t.flexiones ?? "", cooper_m: t.cooper ?? "", xp: dayXP(k), json: JSON.stringify(d),
  };
}
let syncT = null, syncing = false;
function scheduleSync() {
  if (!S.settings.url) { setSync("", "Local"); return; }
  setSync("pend", "Pendiente"); clearTimeout(syncT); syncT = setTimeout(sync, 2500);
}
async function call(url, opts = {}, ms = 25000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...opts, signal: ctl.signal, redirect: "follow" });
    const txt = await r.text();
    try { return JSON.parse(txt); }
    catch (e) { throw new Error(/<html|<!DOCTYPE/i.test(txt) ? "Google devuelve una página, no datos: revisa que el acceso sea «Cualquier usuario» y que la URL acabe en /exec" : "Respuesta rara: " + txt.slice(0, 80)); }
  } catch (e) {
    if (e.name === "AbortError") throw new Error("Google no responde (más de 25 s)");
    if (e instanceof TypeError) throw new Error("No se pudo conectar con la URL: revisa que esté bien copiada y acabe en /exec");
    throw e;
  } finally { clearTimeout(t); }
}
async function sync() {
  if (!S.settings.url || syncing || !S.dirty.length) { if (S.settings.url && !S.dirty.length && !syncing) setSync("ok", "Sincronizado"); return; }
  if (!navigator.onLine) { setSync("pend", "Sin conexión"); return; }
  syncing = true; const batch = [...S.dirty];
  setSync("pend", "Subiendo…");
  try {
    const j = await call(S.settings.url, { method: "POST", body: JSON.stringify({ token: S.settings.token, action: "save", rows: batch.map(flat) }) });
    if (!j.ok) throw new Error(j.error === "clave" ? "La palabra secreta no coincide con la de Code.gs" : j.error || "error");
    S.dirty = S.dirty.filter(k => !batch.includes(k)); S.settings.lastSync = Date.now(); S.settings.lastError = "";
    localStorage.setItem(KEY, JSON.stringify(S)); setSync("ok", "Sincronizado");
  } catch (e) {
    S.settings.lastError = e.message; localStorage.setItem(KEY, JSON.stringify(S));
    setSync("err", "Error · toca ⚙️");
  } finally { syncing = false; }
}
async function testConn(url, token) {
  try {
    const j = await call(url + (url.includes("?") ? "&" : "?") + "action=all&token=" + encodeURIComponent(token));
    if (!j.ok) return j.error === "clave" ? "❌ La palabra secreta no coincide con la de Code.gs" : "❌ " + j.error;
    return `✅ Conexión correcta · ${j.rows.length} días en la Hoja`;
  } catch (e) { return "❌ " + e.message; }
}
async function restore() {
  if (!S.settings.url) return toast("Primero pon la dirección del script");
  setSync("pend", "Descargando…");
  try {
    const u = S.settings.url + (S.settings.url.includes("?") ? "&" : "?") + "action=all&token=" + encodeURIComponent(S.settings.token);
    const j = await call(u);
    if (!j.ok) throw new Error(j.error);
    let n = 0;
    for (const row of j.rows) {
      if (!row.fecha || !row.json) continue;
      let d; try { d = JSON.parse(row.json); } catch (e) { continue; }
      const cur = S.days[row.fecha];
      if (!cur || (d.updated || 0) > (cur.updated || 0)) { S.days[row.fecha] = d; n++; }
    }
    localStorage.setItem(KEY, JSON.stringify(S)); checkLogros(true); renderAll(); setSync("ok", "Sincronizado"); toast(`${n} días recuperados`);
  } catch (e) { setSync("err", "Error al descargar"); toast("No se pudo descargar. Revisa la dirección y la clave."); }
}
function settings() {
  const s = S.settings;
  openSheet(`<h3>Ajustes</h3><div class="sub" style="margin-bottom:6px">Conecta la app con tu Hoja de cálculo de Google para tener copia y para que Claude pueda leer tus datos.</div>
    <div class="field"><input class="wide" id="sUrl" placeholder="Dirección del script (https://script.google.com/…/exec)" value="${esc(s.url || "")}"></div>
    <div class="field"><input class="wide" id="sTok" placeholder="Clave secreta" value="${esc(s.token || "")}"></div>
    <div class="sub" style="margin:8px 0">${s.lastSync ? "Última sincronización: " + new Date(s.lastSync).toLocaleString("es-ES") : "Aún no se ha sincronizado."} · ${S.dirty.length} días pendientes</div>
    ${s.lastError ? `<div class="warn">Último error: ${esc(s.lastError)}</div>` : ""}
    <div id="sTest" class="sub" style="margin:8px 0"></div>
    <div class="row"><button class="btn ghost grow" id="sProbar">Probar conexión</button><button class="btn grow" id="sSave">Guardar y sincronizar</button></div>
    <div class="sub" style="margin-top:10px;text-align:center">Versión de la app: <b>11</b></div>
    <div class="row" style="margin-top:8px"><button class="btn ghost grow" id="sAll">Subir todo</button><button class="btn ghost grow" id="sRest">Traer de Google</button></div>
    <div class="row" style="margin-top:8px"><button class="btn ghost grow" id="sExp">Exportar copia</button><button class="btn ghost grow" id="sClose">Cerrar</button></div>`, r => {
    r.querySelector("#sProbar").onclick = async () => {
      const out = r.querySelector("#sTest"); out.textContent = "Probando…";
      out.textContent = await testConn(r.querySelector("#sUrl").value.trim(), r.querySelector("#sTok").value.trim());
    };
    r.querySelector("#sSave").onclick = () => { s.url = r.querySelector("#sUrl").value.trim(); s.token = r.querySelector("#sTok").value.trim(); save(); closeSheet(); sync(); };
    r.querySelector("#sAll").onclick = () => { S.dirty = sortedDays(); save(); closeSheet(); sync(); toast("Subiendo todos los días"); };
    r.querySelector("#sRest").onclick = () => { closeSheet(); restore(); };
    r.querySelector("#sClose").onclick = closeSheet;
    r.querySelector("#sExp").onclick = async () => {
      const txt = JSON.stringify(S.days);
      try { await navigator.clipboard.writeText(txt); toast("Copia guardada en el portapapeles"); } catch (e) { toast("No se pudo copiar"); }
    };
  });
}

// =====================================================================
//  ARRANQUE
// =====================================================================
const TITLES = ["El Tigre", "Dieta", "Boxeo y pesas"];
function renderAll() { renderTigre(); renderDieta(); renderEntreno(); }
// Pestañas: scroll nativo del iPhone (suave), con la barra de abajo o deslizando.
// El carrusel y la tira de días no arrastran la pestaña (overscroll-behavior / touch-action en el CSS).
let TAB = 0;
function goTab(i, smooth = true) { const p = $("#pager"); TAB = Math.max(0, Math.min(2, i)); p.scrollTo({ left: TAB * p.clientWidth, behavior: smooth ? "smooth" : "auto" }); marcarTab(); }
function marcarTab() {
  document.querySelectorAll("#tabs button").forEach((b, j) => b.classList.toggle("on", j === TAB));
  $("#title").textContent = TITLES[TAB] || "El Tigre";
}
function initTabs() {
  const p = $("#pager");
  document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => goTab(+b.dataset.i));
  let raf = 0;
  p.addEventListener("scroll", () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; const i = Math.round(p.scrollLeft / p.clientWidth); if (i !== TAB) { TAB = i; marcarTab(); } });
  }, { passive: true });
  window.addEventListener("resize", () => goTab(TAB, false));
}
$("#btnSettings").onclick = settings;
window.addEventListener("online", () => sync());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { renderAll(); sync(); fetchReportes(); fetchSalud(); fetchSemanal(); if (REST) pintaDescanso(); }
});
initTabs(); checkLogros(true); renderAll();
if (S.settings.url) { setSync(S.dirty.length ? "pend" : "ok", S.dirty.length ? "Pendiente" : "Sincronizado"); sync(); fetchReportes(); fetchSalud(); fetchSemanal(); } else setSync("", "Local");
$("#restMas").onclick = () => { if (REST) { REST.fin += 15000; pintaDescanso(); } };
$("#restFin").onclick = () => { REST = null; pintaDescanso(); };
// Actualizaciones: busca versión nueva al abrir o volver a la app, y recarga sola cuando la instala
if ("serviceWorker" in navigator && location.protocol === "https:") {
  const habia = !!navigator.serviceWorker.controller; let recargado = false;
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(reg => {
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (habia && !recargado) { recargado = true; location.reload(); } });
}
