// =====================================================================
//  EL TIGRE · funciones añadidas (bloques 1 a 5)
//  Se carga ANTES de app.js; sus funciones solo se usan una vez que
//  app.js ha arrancado (usa S, day, peek, save, toast… de app.js).
// =====================================================================
"use strict";

const lunes = k => { const d = dateOf(k); return addDays(k, -((d.getDay() + 6) % 7)); };
const media = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const hhmm = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const chips = (name, opts, cur) => `<div class="chips">${opts.map(([v, l]) => `<button class="chip ${String(cur) === String(v) ? "on" : ""}" data-${name}="${v}">${l}</button>`).join("")}</div>`;

// =====================================================================
//  A1 · PESO DE TENDENCIA Y RITMO
// =====================================================================
// Media móvil exponencial (α = 0,1 por día, como Happy Scale): el agua de un día no la mueve.
function tendencias() {
  const ks = sortedDays().filter(k => num(peek(k).peso) != null);
  if (!ks.length) return {};
  const out = {}, hoy = TODAY(); let t = peek(ks[0]).peso, k = ks[0];
  while (k <= hoy) { const w = num(peek(k).peso); if (w != null) t = t + 0.1 * (w - t); out[k] = t; k = addDays(k, 1); }
  out[ks[0]] = peek(ks[0]).peso;
  return out;
}
function tendencia(k = TODAY()) { const T = tendencias(); if (T[k] != null) return T[k]; const ks = Object.keys(T).filter(x => x <= k).sort(); return ks.length ? T[ks[ks.length - 1]] : null; }
function ritmo(k = TODAY()) {
  const T = tendencias(), ks = Object.keys(T).sort();
  if (ks.length < 8) return null;
  const hace = addDays(k, -7); if (T[hace] == null || T[k] == null) return null;
  let pesajes = 0; for (let i = 0; i < 7; i++) if (num(peek(addDays(k, -i)).peso) != null) pesajes++;
  if (pesajes < 3) return null;
  const kg = T[k] - T[hace], pct = -kg / T[hace] * 100;
  const est = pct > 1 ? ["var(--bad)", "Demasiado rápido: riesgo de perder músculo. Come un poco más."]
    : pct >= 0.5 ? ["var(--ok)", "Ritmo ideal."]
    : pct > 0 ? ["var(--acc2)", "Lento. Revisa el fin de semana y los extras."]
    : ["var(--acc2)", "Esta semana no estás bajando."];
  return { kg, pct, color: est[0], txt: est[1] };
}

// =====================================================================
//  A2 · PLANIFICADOR HASTA EL DEBUT
// =====================================================================
function debut() {
  const D = PLAN.debut, ini = pesoInicio();
  if (!ini) return null;
  const meta = addDays(D.fecha, -D.margenDias), dias = Math.round((dateOf(meta) - dateOf(ini.k)) / 864e5);
  if (dias <= 0) return null;
  const sem = dias / 7, pctReq = (1 - Math.pow(D.peso / ini.w, 1 / sem)) * 100;
  const curva = k => { const t = Math.round((dateOf(k) - dateOf(ini.k)) / 864e5); return t <= 0 ? ini.w : t >= dias ? D.peso : ini.w * Math.pow(D.peso / ini.w, t / dias); };
  // lo que hace falta desde hoy, con la tendencia actual
  const tHoy = tendencia(), restan = (dateOf(meta) - dateOf(TODAY())) / 864e5 / 7;
  const pctHoy = tHoy && restan > 0 && tHoy > D.peso ? (1 - Math.pow(D.peso / tHoy, 1 / restan)) * 100 : null;
  return { ini, meta, dias, pctReq, curva, pctHoy, fecha: D.fecha, peso: D.peso };
}

// =====================================================================
//  A4 · PRESUPUESTO SEMANAL DE CALORÍAS
// =====================================================================
function presupuesto(k = SEL) {
  const l = lunes(k); let total = 0, previsto = 0, comido = 0, dias = 0;
  for (let i = 0; i < 7; i++) {
    const kk = addDays(l, i), n = dayNutrition(kk); total += n.target;
    if (n.any) { comido += n.eaten.k; previsto += n.target; dias++; }
  }
  return { l, total, previsto, comido, dias, dif: comido - previsto };
}
function presupuestoCard(k) {
  const p = presupuesto(k), fin = addDays(p.l, 6), col = p.dif > 300 ? "var(--bad)" : p.dif > 100 ? "var(--acc2)" : "var(--ok)";
  const txt = !p.dias ? "Marca tus comidas y aquí verás cómo va la semana."
    : p.dif > 300 ? `Vas <b style="color:${col}">${Math.round(p.dif)} kcal por encima</b> de lo previsto. No lo compenses pasando hambre: vuelve a tu plan normal y protege el fin de semana.`
    : p.dif > 100 ? `Vas <b style="color:${col}">${Math.round(p.dif)} kcal por encima</b> de lo previsto. Nada grave si el finde sale bien.`
    : `Vas <b style="color:${col}">${p.dif < 0 ? Math.round(-p.dif) + " kcal por debajo" : "clavado"}</b> de lo previsto. Así se gana el fin de semana.`;
  return `<div class="card"><h2>🗓️ Semana <small>${dateOf(p.l).getDate()}-${dateOf(fin).getDate()} ${MESES[dateOf(fin).getMonth()].slice(0, 3)}</small></h2>
    ${macroBar("Calorías de la semana", p.comido, p.total, "kcal", col)}
    <div class="sub" style="margin-top:6px">${txt}</div>
    <div class="sub" style="margin-top:4px;font-size:12px">${p.dias} ${p.dias === 1 ? "día registrado" : "días registrados"} · sábado con ${PLAN.objetivos.sabadoExtra} kcal reservadas (tope ${PLAN.objetivos.kcalDescanso + PLAN.objetivos.sabadoExtra} kcal)</div></div>`;
}

// =====================================================================
//  D1 · PLAN SI-ENTONCES DEL FIN DE SEMANA
// =====================================================================
const SUG_FINDE = [
  ["Si salgo a cenar", "pido carne o pescado a la plancha y no repito"],
  ["Si me apetece picar por la tarde", "me tomo un yogur proteico y salgo a caminar 15 minutos"],
  ["Si hay alcohol", "máximo 2 y un vaso de agua entre medias"],
  ["Si pido comida a domicilio", "solo el sábado y dentro de mis 500 kcal de más"],
  ["Si me levanto tarde", "desayuno mi bol igual, sin saltarme comidas"],
  ["Si estoy aburrido en casa", "salgo a dar una vuelta antes de abrir la nevera"],
];
const viernesDe = k => { const d = dateOf(k).getDay(); return d === 5 ? k : d === 6 ? addDays(k, -1) : d === 0 ? addDays(k, -2) : null; };
function findeCard(k) {
  const dow = dateOf(k).getDay();
  if (dow === 1 || dow === 2) { // lunes y martes: ¿lo cumpliste?
    const vie = addDays(lunes(k), -3), f = peek(vie).finde;
    if (!f || !(f.planes || []).length) return "";
    return `<div class="card"><h2>🛡️ ¿Cumpliste tu plan del finde?</h2>
      ${f.planes.map((p, i) => `<div class="plan"><div><b>${esc(p.si)}</b>, entonces ${esc(p.entonces)}.</div>
        <div class="seg"><button class="yes ${(f.check || [])[i] === true ? "on" : ""}" data-fchk="${vie}|${i}|1">✓ Sí</button><button class="no ${(f.check || [])[i] === false ? "on" : ""}" data-fchk="${vie}|${i}|0">✗ No</button></div></div>`).join("")}</div>`;
  }
  const vie = viernesDe(k); if (!vie) return "";
  const f = peek(vie).finde || { planes: [] };
  return `<div class="card"><h2>🛡️ Plan del fin de semana <small>${f.planes.length} / 3</small></h2>
    <div class="sub" style="margin-bottom:8px">Decide ahora qué harás en los momentos de riesgo. Escrito funciona mejor.</div>
    ${f.planes.map((p, i) => `<div class="plan"><div class="grow"><b>${esc(p.si)}</b>, entonces ${esc(p.entonces)}.</div><button class="btn ghost small" data-fdel="${vie}|${i}">Quitar</button></div>`).join("")}
    ${f.planes.length < 3 ? `<button class="btn ghost wide" data-fadd="${vie}">Añadir un plan</button>` : ""}</div>`;
}
function bindFinde(root) {
  root.querySelectorAll("[data-fadd]").forEach(b => b.onclick = () => {
    const vie = b.dataset.fadd;
    openSheet(`<h3>🛡️ Plan si-entonces</h3><div class="sub" style="margin-bottom:8px">Toca una idea o escribe la tuya.</div>
      <div class="sugs">${SUG_FINDE.map((s, i) => `<button class="chip" data-sug="${i}">${esc(s[0])}…</button>`).join("")}</div>
      <div class="field"><label for="fSi">Si…</label><input class="wide" id="fSi" placeholder="Si salgo a cenar"></div>
      <div class="field"><label for="fEn">Entonces…</label><input class="wide" id="fEn" placeholder="pido carne a la plancha y no repito"></div>
      <div class="row" style="margin-top:14px"><button class="btn ghost grow" id="fC">Cancelar</button><button class="btn grow" id="fS">Guardar</button></div>`, r => {
      r.querySelectorAll("[data-sug]").forEach(x => x.onclick = () => { const s = SUG_FINDE[+x.dataset.sug]; r.querySelector("#fSi").value = s[0]; r.querySelector("#fEn").value = s[1]; });
      r.querySelector("#fC").onclick = closeSheet;
      r.querySelector("#fS").onclick = () => {
        const si = r.querySelector("#fSi").value.trim().replace(/^si\s+/i, "Si "), en = r.querySelector("#fEn").value.trim().replace(/^entonces\s+/i, "");
        if (!si || !en) return toast("Rellena las dos partes");
        const f = day(vie).finde = day(vie).finde || { planes: [] }; f.planes.push({ si: si.slice(0, 90), entonces: en.slice(0, 120) });
        save(vie); closeSheet(); renderAll();
      };
    });
  });
  root.querySelectorAll("[data-fdel]").forEach(b => b.onclick = () => { const [vie, i] = b.dataset.fdel.split("|"); day(vie).finde.planes.splice(+i, 1); save(vie); renderAll(); });
  root.querySelectorAll("[data-fchk]").forEach(b => b.onclick = () => {
    const [vie, i, v] = b.dataset.fchk.split("|"), f = day(vie).finde; f.check = f.check || [];
    f.check[+i] = f.check[+i] === (v === "1") ? null : v === "1"; save(vie); renderAll();
  });
}

// =====================================================================
//  A7 · LISTA DE LA COMPRA Y BATCH COOKING
// =====================================================================
function listaCompra(desde) {
  const tot = {}, tuppers = [];
  for (let i = 0; i < 7; i++) {
    const k = addDays(desde, i), plan = planOf(k), tpl = DAY_TEMPLATES[plan.tipo];
    for (const m of tpl.comidas) {
      if (m.optional && !((peek(k).meals || {})[m.id] || {}).done && m.id !== "verdura1" && m.id !== "verdura2") continue;
      const items = mealItems(k, m, plan);
      if ((m.id === "comida" || m.id === "cena") && !items.some(x => x.food === "relax")) tuppers.push({ k, items });
      for (const x of items) if (x.food !== "relax") tot[x.food] = (tot[x.food] || 0) + x.q;
    }
  }
  return { tot, tuppers };
}
function abrirCompra() {
  const dow = dateOf(TODAY()).getDay(), desde = dow === 5 || dow === 6 || dow === 0 ? addDays(lunes(TODAY()), 7) : lunes(TODAY()); // de viernes a domingo, la semana que viene
  const L = listaCompra(desde);
  const fq = (f, q) => FOODS[f].per === "g" ? (q >= 1000 ? `${fmt(q / 1000, q % 1000 ? 2 : 0)} kg` : `${Math.round(q)} g`) : `${fmt(q, q % 1 ? 1 : 0)} ud.`;
  const filas = Object.entries(L.tot).sort((a, b) => FOODS[a[0]].n.localeCompare(FOODS[b[0]].n)).map(([f, q]) => `${FOODS[f].e} ${FOODS[f].n}: ${fq(f, q)}`);
  const lote = (a, b) => { const t = L.tuppers.filter(x => x.k >= a && x.k <= b), s = {}; t.forEach(x => x.items.forEach(i => s[i.food] = (s[i.food] || 0) + i.q)); return { n: t.length, s }; };
  const l1 = lote(desde, addDays(desde, 2)), l2 = lote(addDays(desde, 3), addDays(desde, 6));
  const loteTxt = (l, cuando) => !l.n ? "" : `${cuando}: ${l.n} táperes → ${Object.entries(l.s).map(([f, q]) => `${FOODS[f].n.toLowerCase()} ${fq(f, q)}`).join(", ")}`;
  const texto = `🛒 Compra semana del ${dateOf(desde).getDate()} de ${MESES[dateOf(desde).getMonth()]}\n\n${filas.map(x => "• " + x).join("\n")}\n\n🍱 Batch cooking\n${loteTxt(l1, "Domingo (para lunes-miércoles)")}\n${loteTxt(l2, "Miércoles (para jueves-domingo)")}\n\nEl pollo cocinado aguanta 3-4 días en la nevera: por eso, dos tandas.`;
  openSheet(`<h3>🛒 Lista de la compra</h3><div class="sub" style="margin-bottom:8px">Semana del ${dateOf(desde).getDate()} de ${MESES[dateOf(desde).getMonth()]}, con tu plan y las opciones que tengas elegidas. Arroz, avena y legumbre en crudo.</div>
    <ul class="compra">${filas.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
    <h3 style="margin-top:14px">🍱 Batch cooking</h3>
    <div class="sub">${esc(loteTxt(l1, "Domingo (para lunes-miércoles)"))}</div>
    <div class="sub" style="margin-top:6px">${esc(loteTxt(l2, "Miércoles (para jueves-domingo)"))}</div>
    <div class="sub" style="margin-top:6px;font-size:12px">El pollo cocinado aguanta 3-4 días en la nevera: por eso, dos tandas.</div>
    <div class="row" style="margin-top:14px"><button class="btn ghost grow" id="cC">Cerrar</button><button class="btn grow" id="cS">Compartir</button></div>`, r => {
    r.querySelector("#cC").onclick = closeSheet;
    r.querySelector("#cS").onclick = async () => {
      try { if (navigator.share) await navigator.share({ title: "Lista de la compra", text: texto }); else { await navigator.clipboard.writeText(texto); toast("Lista copiada"); } } catch (e) {}
    };
  });
}

// =====================================================================
//  A6 · ESCÁNER DE CÓDIGOS DE BARRAS (Open Food Facts)
// =====================================================================
let _detector = null;
async function detector() {
  if (_detector) return _detector;
  const fmts = ["ean_13", "ean_8", "upc_a", "upc_e"];
  if ("BarcodeDetector" in window) { try { const s = await BarcodeDetector.getSupportedFormats(); if (s.includes("ean_13")) return (_detector = new BarcodeDetector({ formats: fmts })); } catch (e) {} }
  const mod = await import("https://cdn.jsdelivr.net/npm/barcode-detector@3/dist/es/ponyfill.js/+esm");
  return (_detector = new mod.BarcodeDetector({ formats: fmts }));
}
async function buscaProducto(code) {
  const mio = (S.productos || []).find(p => p.code === code); if (mio) return mio;
  const j = await (await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_es,brands,nutriments`)).json();
  if (!j || j.status !== 1 || !j.product) return null;
  const p = j.product, nu = p.nutriments || {};
  const k = num(nu["energy-kcal_100g"]) ?? (num(nu.energy_100g) != null ? nu.energy_100g / 4.184 : null);
  return { code, n: [(p.product_name_es || p.product_name || "Producto").trim(), (p.brands || "").split(",")[0].trim()].filter(Boolean).join(" · ").slice(0, 70), k100: k, p100: num(nu.proteins_100g) ?? 0 };
}
function abrirEscaner(k) {
  let stream = null, vivo = true;
  const parar = () => { vivo = false; if (stream) stream.getTracks().forEach(t => t.stop()); };
  openSheet(`<h3>📷 Escanear código</h3>
    <div class="scan"><video id="scV" playsinline muted></video><div class="scanline"></div></div>
    <div class="sub" id="scMsg" style="margin:8px 0">Apunta al código de barras del envase.</div>
    <div class="field"><input class="wide" id="scCode" inputmode="numeric" placeholder="O escribe el número del código"></div>
    <div id="scRes"></div>
    <div class="row" style="margin-top:12px"><button class="btn ghost grow" id="scC">Cerrar</button><button class="btn grow" id="scB">Buscar número</button></div>`, async r => {
    const msg = t => (r.querySelector("#scMsg").textContent = t);
    const cerrar = () => { parar(); closeSheet(); };
    r.querySelector("#scC").onclick = cerrar;
    $("#sheet").onclick = e => { if (e.target.id === "sheet") cerrar(); };
    const mostrar = async code => {
      parar(); msg(`Código ${code}. Buscando…`);
      let p = null; try { p = await buscaProducto(code); } catch (e) { msg("Sin conexión con Open Food Facts. Apúntalo a mano."); return; }
      if (!p || p.k100 == null) { msg("Ese producto no está en la base de datos (o no tiene calorías). Apúntalo a mano en «Añadir»."); return; }
      msg("Encontrado:"); r.querySelector(".scan").style.display = "none"; r.querySelector("#scCode").closest(".field").style.display = "none"; r.querySelector("#scB").style.display = "none";
      r.querySelector("#scRes").innerHTML = `<div class="card" style="margin:0"><b>${esc(p.n)}</b><div class="sub">${Math.round(p.k100)} kcal y ${fmt(p.p100, 1)} g de proteína por 100 g</div>
        <div class="field"><label for="scG">¿Cuántos gramos?</label><input id="scG" inputmode="decimal" placeholder="g"></div>
        <div class="sub" id="scT"></div><button class="btn wide" id="scA" style="margin-top:8px">Añadir a hoy</button></div>`;
      const g = r.querySelector("#scG"), t = r.querySelector("#scT");
      g.oninput = () => { const q = parseNum(g.value); t.textContent = q ? `${Math.round(p.k100 * q / 100)} kcal · ${fmt(p.p100 * q / 100, 1)} g prot` : ""; };
      g.focus();
      r.querySelector("#scA").onclick = () => {
        const q = parseNum(g.value); if (!q) return toast("Pon los gramos");
        (day(k).extra = day(k).extra || []).push({ n: `${p.n} (${Math.round(q)} g)`.slice(0, 80), k: Math.round(p.k100 * q / 100), p: Math.round(p.p100 * q / 10) / 10 });
        S.productos = [p, ...(S.productos || []).filter(x => x.code !== p.code)].slice(0, 40);
        save(k); cerrar(); toast("Añadido"); renderAll();
      };
    };
    r.querySelector("#scB").onclick = () => { const c = r.querySelector("#scCode").value.replace(/\D/g, ""); if (c.length < 8) return toast("Escribe el número completo"); mostrar(c); };
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      const v = r.querySelector("#scV"); v.srcObject = stream; v.play().catch(() => {});
      msg("Cargando el lector…"); const det = await detector(); msg("Apunta al código de barras del envase.");
      const loop = async () => {
        if (!vivo) return;
        try { const c = await det.detect(v); if (c && c.length) return mostrar(c[0].rawValue); } catch (e) {}
        setTimeout(loop, 250);
      };
      loop();
    } catch (e) { msg("No puedo usar la cámara. Escribe el número del código."); r.querySelector(".scan").style.display = "none"; }
  });
}
function misProductos(k) {
  const ps = S.productos || []; if (!ps.length) return "";
  return `<div class="sub" style="margin:10px 0 4px">Escaneados antes:</div><div class="chips">${ps.slice(0, 8).map((p, i) => `<button class="chip" data-prod="${i}">${esc(p.n.split(" · ")[0].slice(0, 28))}</button>`).join("")}</div>`;
}

// =====================================================================
//  D2 · REGISTRO DE ANTOJOS
// =====================================================================
const SENT = [["aburrido", "😐 Aburrido"], ["cansado", "😴 Cansado"], ["social", "🍻 Con gente"], ["estres", "😤 Estresado"], ["hambre", "🍽️ Hambre real"], ["triste", "😔 Triste"], ["celebra", "🎉 Celebración"]];
const ALTERNATIVAS = ["Yogur proteico o queso batido", "Una pieza de fruta", "Agua con gas o café", "Chicle sin azúcar", "Caminar 10-15 minutos", "Esperar 15 minutos y volver a decidir"];
function antojosCard(k) {
  const a = peek(k).antojos || [];
  const sem = []; for (let i = 0; i < 7; i++) sem.push(...(peek(addDays(lunes(k), i)).antojos || []));
  const top = {}; sem.forEach(x => (x.sent || []).forEach(s => top[s] = (top[s] || 0) + 1));
  const t = Object.entries(top).sort((x, y) => y[1] - x[1])[0];
  return `<div class="card"><h2>😋 Antojos <small>${sem.length} esta semana</small></h2>
    ${a.map(x => `<div class="extra"><div class="grow">${x.h} · ${x.tipo === "exceso" ? "Me he pasado" : x.resistido ? "Antojo resistido 💪" : "Antojo"}<div class="sub">${(x.sent || []).map(s => (SENT.find(z => z[0] === s) || [, s])[1]).join(" · ")}${x.que ? " · " + esc(x.que) : ""}</div></div></div>`).join("")}
    ${t && sem.length >= 3 ? `<div class="sub" style="margin-top:6px">Lo que más se repite: <b style="color:var(--ink)">${(SENT.find(z => z[0] === t[0]) || [, t[0]])[1]}</b></div>` : ""}
    <div class="row" style="margin-top:10px"><button class="btn ghost grow" data-antojo="antojo">Tengo antojo</button><button class="btn ghost grow" data-antojo="exceso">Me he pasado</button></div></div>`;
}
function bindAntojos(root, k) {
  root.querySelectorAll("[data-antojo]").forEach(b => b.onclick = () => {
    const tipo = b.dataset.antojo, sel = new Set(); let res = null;
    const vie = viernesDe(k) || addDays(lunes(k), -3), planes = (peek(vie).finde || {}).planes || [];
    openSheet(`<h3>${tipo === "exceso" ? "Me he pasado" : "Tengo antojo"}</h3><div class="sub" style="margin-bottom:8px">Sin castigo: apuntarlo es lo que te ayuda a ver por qué pasa.</div>
      <div class="sub">¿Cómo estabas?</div>
      <div class="chips" id="aS">${SENT.map(([v, l]) => `<button class="chip" data-s="${v}">${l}</button>`).join("")}</div>
      <div class="field"><input class="wide" id="aQ" placeholder="${tipo === "exceso" ? "Qué pasó (p. ej. pizza con amigos)" : "Qué te apetecía"}"></div>
      ${tipo === "antojo" ? `<div class="sub" style="margin-top:8px">Prueba antes una de estas:</div><ul class="rules">${[...planes.map(p => `${p.si}, entonces ${p.entonces}`), ...ALTERNATIVAS].slice(0, 6).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
        <div class="seg" id="aR"><button class="yes" data-r="1">Lo he resistido</button><button class="no" data-r="0">No lo he resistido</button></div>` : ""}
      <div class="row" style="margin-top:14px"><button class="btn ghost grow" id="aC">Cancelar</button><button class="btn grow" id="aG">Guardar</button></div>`, r => {
      r.querySelectorAll("[data-s]").forEach(x => x.onclick = () => { const v = x.dataset.s; sel.has(v) ? sel.delete(v) : sel.add(v); x.classList.toggle("on", sel.has(v)); });
      r.querySelectorAll("[data-r]").forEach(x => x.onclick = () => { res = x.dataset.r === "1"; r.querySelectorAll("[data-r]").forEach(y => y.classList.toggle("on", y === x)); });
      r.querySelector("#aC").onclick = closeSheet;
      r.querySelector("#aG").onclick = () => {
        (day(k).antojos = day(k).antojos || []).push({ h: k === TODAY() ? hhmm() : "—", tipo, sent: [...sel], que: r.querySelector("#aQ").value.trim().slice(0, 80), ...(tipo === "antojo" && res != null ? { resistido: res } : {}) });
        save(k); closeSheet(); toast(tipo === "antojo" && res ? "💪 Bien resistido" : "Apuntado"); renderAll();
      };
    });
  });
}

// =====================================================================
//  B2 · CARGA DE ENTRENAMIENTO (RPE de sesión + TRIMP)
// =====================================================================
const RPE_TXT = ["Reposo", "Muy, muy suave", "Suave", "Moderado", "Algo duro", "Duro", "Duro", "Muy duro", "Muy duro", "Casi máximo", "Máximo"];
function rpeBlock(tipo, k) {
  const v = (peek(k).rpe || {})[tipo];
  return `<div class="rpe"><div class="sub">¿Qué tal de duro? <span class="muted">(RPE, 10 min después)</span>${v != null ? ` · <b style="color:var(--ink)">${v} · ${RPE_TXT[v]}</b>` : ""}</div>
    <div class="rpes">${Array.from({ length: 11 }, (_, i) => `<button class="${v === i ? "on" : ""}" data-rpe="${tipo}|${i}">${i}</button>`).join("")}</div></div>`;
}
function fcReposo() { const v = []; for (const kk of sortedDays().reverse()) { const f = num((peek(kk).checkin || {}).fcr); if (f) v.push(f); if (v.length >= 7) break; } return v.length ? media(v) : 65; }
function cargaDia(k) {
  const d = peek(k), r = d.rpe || {}; let srpe = 0, trimp = 0;
  const ses = [["boxeo", d.boxeoHR, d.boxeo === true, 150], ["pesas", d.gymHR, (d.gym || {}).done === true, 45]];
  for (const [t, h, hecho, defMin] of ses) {
    const min = num((h || {}).min) || (hecho || r[t] != null ? defMin : 0);
    if (r[t] != null) srpe += r[t] * min;
    if (h && num(h.fcm) && min) { const fr = fcReposo(), hr = Math.max(0, Math.min(1, (h.fcm - fr) / (fcMax() - fr))); trimp += min * hr * 0.64 * Math.exp(1.92 * hr); }
  }
  return { srpe, trimp };
}
function cargaCard(k) {
  const l = lunes(k), dias = Array.from({ length: 7 }, (_, i) => addDays(l, i)), c = dias.map(cargaDia);
  const tot = c.reduce((a, b) => a + b.srpe, 0), trimp = c.reduce((a, b) => a + b.trimp, 0);
  const prev = [1, 2, 3, 4].map(w => Array.from({ length: 7 }, (_, i) => cargaDia(addDays(l, i - 7 * w)).srpe).reduce((a, b) => a + b, 0)).filter(x => x > 0);
  const base = media(prev), ratio = base ? tot / base : null;
  const vals = c.map(x => x.srpe), m = media(vals), sd = Math.sqrt(media(vals.map(x => (x - m) ** 2)) || 0), mono = sd ? m / sd : null;
  const max = Math.max(1, ...vals, base ? base / 5 : 0);
  let aviso = "";
  if (ratio && ratio > 1.3) aviso = `<div class="warn">⚠️ Esta semana llevas un ${Math.round((ratio - 1) * 100)} % más de carga que tu media de las últimas semanas. Con el déficit, cuidado: duerme bien y no fuerces la próxima sesión.</div>`;
  else if (mono && mono > 2 && tot > 0 && dias.filter(x => x <= TODAY()).length === 7) aviso = `<div class="warn">⚠️ Semana muy monótona (todos los días igual de duros). Alterna días más suaves.</div>`;
  return `<div class="card"><h2>📈 Carga de la semana <small>${Math.round(tot)} UA</small></h2>
    <div class="cbars">${dias.map((x, i) => `<div><i style="height:${Math.round(vals[i] / max * 100)}%"></i><span>${DIAS_C[dateOf(x).getDay()]}</span></div>`).join("")}</div>
    <div class="sub" style="margin-top:6px">${base ? `Media de las semanas anteriores: ${Math.round(base)} UA${ratio ? ` · esta semana ${ratio < 1 ? "por debajo" : `+${Math.round((ratio - 1) * 100)} %`}` : ""}` : "Marca el RPE de cada sesión: en unas semanas verás si acumulas fatiga."}${trimp ? ` · TRIMP ${Math.round(trimp)}` : ""}</div>
    ${aviso}<div class="sub" style="font-size:12px;margin-top:4px">Carga = esfuerzo (RPE 0-10) × minutos. TRIMP sale de tus pulsaciones.</div></div>`;
}

// =====================================================================
//  B3 · PROGRESIÓN Y RÉCORDS · B4 · DESCANSO ENTRE SERIES
// =====================================================================
const rango = r => { const m = String(r).match(/(\d+)\s*-\s*(\d+)/); if (m) return [+m[1], +m[2]]; const n = String(r).match(/\d+/); return n ? [+n[0], +n[0]] : [0, 0]; };
function ultimaSesion(eid, antesDe) {
  for (const k of sortedDays().reverse()) { if (k >= antesDe) continue; const E = ((peek(k).gym || {}).ex || {})[eid]; if (E && ((E.sets || []).some(Boolean) || num(E.kg) != null)) return { k, E }; }
  return null;
}
function record(eid, antesDe) { let best = null; for (const k of sortedDays()) { if (antesDe && k >= antesDe) continue; const E = ((peek(k).gym || {}).ex || {})[eid]; if (E && num(E.kg) != null && (best == null || E.kg > best)) best = E.kg; } return best; }
function progresion(e, k) {
  const u = ultimaSesion(e.id, k), rec = record(e.id, k), [, max] = rango(e.r);
  let sug = "";
  if (u && u.E.top) sug = `<div class="sube">⬆️ La última vez llegaste a ${max} en todas: hoy sube ${num(u.E.kg) != null ? "1-2 kg" : "la dificultad"} (o chaleco, tempo lento 3 s o pausa).</div>`;
  else if (u) sug = `<div class="sub" style="font-size:12px">Mismo peso que la última vez y busca llegar a ${max} repeticiones en todas las series.</div>`;
  return { sug, rec };
}
function topBlock(e, E, n) {
  if ((E.sets || []).filter(Boolean).length < n) return "";
  const [, max] = rango(e.r);
  return `<div class="sub" style="margin-top:6px">¿Llegaste a ${max} repeticiones en todas las series?</div>
    <div class="seg" style="margin-top:4px"><button class="yes ${E.top === true ? "on" : ""}" data-top="${e.id}|1">Sí</button><button class="no ${E.top === false ? "on" : ""}" data-top="${e.id}|0">No</button></div>`;
}
const DESC_LARGO = ["hack", "prensa", "incl", "militar", "jalon", "remoA", "pressM", "remoMan", "jalonT", "femoral"];
let REST = null;
function beep() {
  try {
    const A = beep.ctx = beep.ctx || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach(t => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = 880; o.connect(g); g.connect(A.destination); g.gain.setValueAtTime(0.25, A.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, A.currentTime + t + 0.2); o.start(A.currentTime + t); o.stop(A.currentTime + t + 0.22); });
  } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
}
function descanso(eid) {
  const seg = DESC_LARGO.includes(eid) ? 90 : 60;
  beep.ctx = beep.ctx || (window.AudioContext || window.webkitAudioContext ? new (window.AudioContext || window.webkitAudioContext)() : null); // se activa con el toque
  if (beep.ctx && beep.ctx.state === "suspended") beep.ctx.resume();
  REST = { fin: Date.now() + seg * 1000 }; pintaDescanso();
}
function pintaDescanso() {
  const el = $("#rest"); if (!el) return;
  if (!REST) { el.classList.remove("on"); return; }
  const s = Math.ceil((REST.fin - Date.now()) / 1000);
  if (s <= 0) { REST = null; el.classList.remove("on"); beep(); toast("⏱ ¡A por la siguiente serie!"); return; }
  el.classList.add("on"); $("#restT").textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`;
  clearTimeout(pintaDescanso._t); pintaDescanso._t = setTimeout(pintaDescanso, 250);
}

// =====================================================================
//  B5 · DIARIO DE BOXEO Y SPARRING
// =====================================================================
const SINTOMAS = ["Dolor de cabeza", "Mareo", "Náuseas", "Visión borrosa", "Confusión", "Pitido en los oídos"];
function diarioBlock(k, plan) {
  const D = peek(k).diario, sp = (D || {}).sp || {};
  const alarma = (sp.sintomas || []).length;
  return `<div class="diario">${D ? `<div class="sub">${D.trabajo ? `🥊 ${esc(D.trabajo)}` : ""}${D.correccion ? `<br>🗣️ Rober: ${esc(D.correccion)}` : ""}${D.foco ? `<br>🎯 Mañana: ${esc(D.foco)}` : ""}${plan.sparring && sp.asaltos ? `<br>🛡️ Sparring: ${sp.asaltos} asaltos · sensación ${sp.sensacion || "—"}/5${sp.golpes ? " · golpes fuertes en la cabeza" : ""}` : ""}</div>` : ""}
    ${alarma ? `<div class="warn" style="border-color:var(--bad)">🚑 Has apuntado síntomas (${sp.sintomas.map(esc).join(", ")}). Para, no vuelvas a hacer sparring y consulta a un médico antes de volver a recibir golpes.</div>` : ""}
    <button class="btn ghost wide small" data-diario="${k}">📝 ${D ? "Editar el diario" : `Diario de ${plan.sparring ? "boxeo y sparring" : "boxeo"}`}</button></div>`;
}
function abrirDiario(k) {
  const plan = planOf(k), D = peek(k).diario || {}, sp = D.sp || {}, sel = new Set(sp.sintomas || []);
  let sens = sp.sensacion || null, golpes = sp.golpes ?? null;
  openSheet(`<h3>📝 Diario · ${cap(nice(k))}</h3>
    <div class="field col"><label for="dT">¿Qué trabajasteis? (combos, técnica)</label><textarea id="dT" rows="2">${esc(D.trabajo || "")}</textarea></div>
    <div class="field col"><label for="dC">Corrección principal de Rober</label><textarea id="dC" rows="2">${esc(D.correccion || "")}</textarea></div>
    <div class="field col"><label for="dF">Foco para la próxima sesión</label><input class="wide" id="dF" value="${esc(D.foco || "")}"></div>
    ${plan.sparring ? `<h3 style="margin-top:12px">🛡️ Sparring</h3>
      <div class="field"><label for="dA">Asaltos</label><input id="dA" inputmode="numeric" value="${sp.asaltos ?? ""}"></div>
      <div class="sub">Sensación (1 mal · 5 genial)</div>${chips("sens", [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]], sens)}
      <div class="field col"><label for="dB">¿Qué funcionó?</label><input class="wide" id="dB" value="${esc(sp.bien || "")}"></div>
      <div class="field col"><label for="dM">¿Qué no funcionó?</label><input class="wide" id="dM" value="${esc(sp.mal || "")}"></div>
      <div class="sub" style="margin-top:8px">¿Recibiste golpes fuertes en la cabeza?</div>
      <div class="seg"><button class="yes ${golpes === false ? "on" : ""}" data-g="0">No</button><button class="no ${golpes === true ? "on" : ""}" data-g="1">Sí</button></div>
      <div class="sub" style="margin-top:8px">¿Algún síntoma después?</div>
      <div class="chips">${SINTOMAS.map(s => `<button class="chip ${sel.has(s) ? "on" : ""}" data-sint="${esc(s)}">${s}</button>`).join("")}</div>` : ""}
    <div class="row" style="margin-top:14px"><button class="btn ghost grow" id="dX">Cancelar</button><button class="btn grow" id="dG">Guardar</button></div>`, r => {
    r.querySelectorAll("[data-sens]").forEach(b => b.onclick = () => { sens = +b.dataset.sens; r.querySelectorAll("[data-sens]").forEach(x => x.classList.toggle("on", x === b)); });
    r.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { golpes = b.dataset.g === "1"; r.querySelectorAll("[data-g]").forEach(x => x.classList.toggle("on", x === b)); });
    r.querySelectorAll("[data-sint]").forEach(b => b.onclick = () => { const s = b.dataset.sint; sel.has(s) ? sel.delete(s) : sel.add(s); b.classList.toggle("on", sel.has(s)); });
    r.querySelector("#dX").onclick = closeSheet;
    r.querySelector("#dG").onclick = () => {
      const v = id => (r.querySelector(id) || {}).value?.trim().slice(0, 200) || "";
      const o = { trabajo: v("#dT"), correccion: v("#dC"), foco: v("#dF") };
      if (plan.sparring) o.sp = { asaltos: parseNum(v("#dA")), sensacion: sens, bien: v("#dB"), mal: v("#dM"), golpes, sintomas: [...sel] };
      day(k).diario = o; if (day(k).boxeo !== true) day(k).boxeo = true;
      save(k); closeSheet(); if (sel.size) toast("🚑 Con síntomas: para y consulta a un médico"); renderAll();
    };
  });
}

// =====================================================================
//  B6 · TEST MENSUAL DE RECUPERACIÓN DE FC
// =====================================================================
function recFCCard() {
  const v = sortedDays().map(k => ({ k, t: peek(k).tests || {} })).filter(x => num(x.t.fcFin) && num(x.t.fc1));
  const u = v[v.length - 1], p = v[v.length - 2], dias = u ? Math.round((dateOf(TODAY()) - dateOf(u.k)) / 864e5) : null;
  const caida = x => x.t.fcFin - x.t.fc1;
  return `<div class="card"><h2>❤️‍🩹 Recuperación de FC <small>${u ? `hace ${dias} días` : "test mensual"}</small></h2>
    ${u ? `<div class="big">−${caida(u)} <span>ppm en 1 min</span></div>
      <div class="sub">${u.t.fcFin} al acabar → ${u.t.fc1} un minuto después${p ? ` · anterior −${caida(p)} (${caida(u) >= caida(p) ? "mejoras ✓" : "algo peor"})` : ""}</div>` : ""}
    <div class="sub" style="margin-top:6px">${!u || dias >= 28 ? "Toca test: " : ""}con la banda puesta, 1 asalto de 3 min de saco a tope. Apunta la FC al acabar y 60 s después en 🏁 Tests. Cuanto más baje, mejor forma.</div></div>`;
}

// =====================================================================
//  C2 · CHECK-IN DE BIENESTAR + FC EN REPOSO · C3 · SUEÑO
// =====================================================================
const CHECK = [["sueno", "😴 Sueño", "fatal", "genial"], ["cuerpo", "💪 Cuerpo", "destrozado", "fresco"], ["estres", "🧠 Estrés", "mucho", "nada"], ["animo", "🙂 Ánimo", "bajo", "alto"], ["hambre", "🍽️ Hambre", "mucha", "nada"]];
function horasSueno(c) {
  if (!c || !c.acuesta || !c.levanta) return null;
  const [a, b] = c.acuesta.split(":").map(Number), [x, y] = c.levanta.split(":").map(Number);
  let h = (x * 60 + y - (a * 60 + b)) / 60; if (h <= 0) h += 24;
  if (h > 14) h -= 12; // «11:30» puesto en AM cuando era 23:30 (selector de 12 h del iPhone)
  return h;
}
function suenoDe(k) { const s = ((S.salud || {})[k] || {}).sueno_h; return num(s) ?? horasSueno(peek(k).checkin); }
function checkinCard() {
  const k = TODAY(), c = peek(k).checkin;
  const sem = []; for (let i = 0; i < 7; i++) { const h = suenoDe(addDays(k, -i)); if (h) sem.push(h); }
  const ms = media(sem);
  if (c && c.hecho) {
    const sc = media(CHECK.map(([id]) => c[id]).filter(Boolean)), col = sc >= 3.5 ? "var(--ok)" : sc >= 2.5 ? "var(--acc2)" : "var(--bad)";
    const fr = num(c.fcr), base = (() => { const v = []; for (let i = 1; i <= 14; i++) { const f = num((peek(addDays(k, -i)).checkin || {}).fcr); if (f) v.push(f); } return v.length >= 4 ? media(v) : null; })();
    const alta = fr && base && fr >= base + 7;
    const h = horasSueno(c);
    return `<div class="card"><h2>🌅 Cómo estás hoy <small><button class="linkbtn" id="ckEdit">Editar</button></small></h2>
      <div class="big" style="color:${col}">${fmt(sc, 1)}<span> / 5 · ${sc >= 3.5 ? "listo para entrenar" : sc >= 2.5 ? "entrena, pero sin forzar" : "hoy toca suave"}</span></div>
      <div class="sub">${h ? `Dormiste ${fmt(h, 1)} h` : ""}${ms ? ` · media semanal ${fmt(ms, 1)} h${ms < 7 ? " ⚠️ menos de 7 h" : ""}` : ""}${fr ? ` · FC en reposo ${fr}${base ? ` (normal ${Math.round(base)})` : ""}` : ""}</div>
      ${alta ? `<div class="warn">Tu FC en reposo está ${Math.round(fr - base)} pulsaciones por encima de lo normal: puede ser fatiga o que te estés poniendo malo. Hoy, suave.</div>` : ""}</div>`;
  }
  return `<div class="card"><h2>🌅 Cómo estás hoy <small>20 segundos</small></h2>
    ${CHECK.map(([id, l, a, b]) => `<div class="ck"><div class="sub"><b style="color:var(--ink)">${l}</b> <span class="muted">1 ${a} · 5 ${b}</span></div>${chips("ck-" + id, [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]], (c || {})[id])}</div>`).join("")}
    <div class="row" style="gap:8px;margin-top:8px"><div class="field col grow"><label for="ckA">Me acosté</label><input type="time" id="ckA" value="${(c || {}).acuesta || ""}"></div><div class="field col grow"><label for="ckL">Me levanté</label><input type="time" id="ckL" value="${(c || {}).levanta || ""}"></div></div>
    <div class="field"><label for="ckF">FC en reposo <span class="muted">opcional</span></label><input id="ckF" inputmode="numeric" placeholder="ppm" value="${(c || {}).fcr ?? ""}"></div>
    <div class="sub" style="font-size:12px">FC en reposo: al despertar, tumbado, con la banda 1-2 minutos (o cuenta el pulso 30 s × 2).</div>
    <button class="btn wide" id="ckSave" style="margin-top:10px">Guardar</button></div>`;
}
function bindCheckin(root) {
  const k = TODAY();
  root.querySelectorAll("[data-ck-sueno],[data-ck-cuerpo],[data-ck-estres],[data-ck-animo],[data-ck-hambre]").forEach(b => b.onclick = () => {
    const id = Object.keys(b.dataset)[0].replace(/^ck/, "").toLowerCase(), v = +Object.values(b.dataset)[0];
    const c = day(k).checkin = day(k).checkin || {}; c[id] = v;
    b.parentNode.querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x === b));
  });
  const sv = root.querySelector("#ckSave");
  if (sv) sv.onclick = () => {
    const c = day(k).checkin = day(k).checkin || {};
    if (CHECK.some(([id]) => !c[id])) return toast("Puntúa las 5 cosas");
    c.acuesta = root.querySelector("#ckA").value || undefined; c.levanta = root.querySelector("#ckL").value || undefined;
    const f = parseNum(root.querySelector("#ckF").value); if (f && f > 30 && f < 130) c.fcr = Math.round(f); else delete c.fcr;
    c.hecho = true; save(k); toast("Check-in guardado · +5 XP"); renderAll();
  };
  const ed = root.querySelector("#ckEdit"); if (ed) ed.onclick = () => { day(k).checkin.hecho = false; renderTigre(); };
}

// =====================================================================
//  D4 · RACHAS CON COMODÍN Y RETOS SEMANALES
// =====================================================================
const RACHAS = {
  registro: { e: "📝", n: "Registro", ok: k => { const d = peek(k); return num(d.peso) != null || (d.agua || 0) > 0 || dayNutrition(k).any || d.boxeo != null || (d.gym || {}).done != null; } },
  entreno: { e: "🥊", n: "Entreno", ok: k => { const p = planOf(k), d = peek(k); return !p.boxeo && !p.gym ? true : (p.boxeo ? d.boxeo === true : true) && (p.gym ? (d.gym || {}).done === true : true); } },
  proteina: { e: "💪", n: "Proteína", ok: k => dayNutrition(k).eaten.p >= PLAN.objetivos.proteina },
};
function racha(id) {
  const R = RACHAS[id]; let n = 0, k = TODAY(); const usados = new Set();
  if (!R.ok(k)) k = addDays(k, -1);
  for (let i = 0; i < 1000; i++) {
    if (k < (sortedDays()[0] || k)) break;
    if (R.ok(k)) n++;
    else { const w = lunes(k); if (usados.has(w)) break; usados.add(w); }
    k = addDays(k, -1);
  }
  return { n, comodines: usados.size };
}
const RETOS = [
  { id: "finde", n: "Fin de semana dentro del presupuesto", xp: 200, ok: l => [5, 6].every(i => { const n = dayNutrition(addDays(l, i)); return n.any && !n.over; }) },
  { id: "prot", n: "5 días con 150 g de proteína", xp: 150, ok: l => [0, 1, 2, 3, 4, 5, 6].filter(i => RACHAS.proteina.ok(addDays(l, i))).length >= 5 },
  { id: "peso", n: "Pesarte 6 de 7 días", xp: 100, ok: l => [0, 1, 2, 3, 4, 5, 6].filter(i => num(peek(addDays(l, i)).peso) != null).length >= 6 },
  { id: "agua", n: "3 litros de agua 5 días", xp: 100, ok: l => [0, 1, 2, 3, 4, 5, 6].filter(i => (peek(addDays(l, i)).agua || 0) >= PLAN.objetivos.agua).length >= 5 },
  { id: "plan", n: "Cumplir tu plan del finde", xp: 150, ok: l => { const f = peek(addDays(l, -3)).finde; return !!f && (f.check || []).filter(x => x === true).length >= Math.max(1, (f.planes || []).length); } },
  { id: "todo", n: "Registrar los 7 días", xp: 100, ok: l => [0, 1, 2, 3, 4, 5, 6].every(i => RACHAS.registro.ok(addDays(l, i))) },
];
const retoDe = l => RETOS[Math.abs(Math.round((dateOf(l) - dateOf("2026-12-14")) / 864e5 / 7)) % RETOS.length];
function retosXP() {
  const ks = sortedDays(); if (!ks.length) return 0;
  let xp = 0, l = lunes(ks[0]); const hoy = lunes(TODAY());
  while (l <= hoy) { const r = retoDe(l); if (r.ok(l)) xp += r.xp; l = addDays(l, 7); }
  return xp;
}
function rachasCard() {
  const l = lunes(TODAY()), r = retoDe(l), hecho = r.ok(l);
  return `<div class="card"><h2>🔥 Rachas <small>1 comodín por semana</small></h2>
    <div class="rachas">${Object.keys(RACHAS).map(id => { const x = racha(id); return `<div><b>${RACHAS[id].e} ${x.n}</b><span>${RACHAS[id].n}${x.comodines ? ` · ${x.comodines} 🃏` : ""}</span></div>`; }).join("")}</div>
    <div class="reto ${hecho ? "ok" : ""}"><b>${hecho ? "✅" : "🎯"} Reto de la semana: ${r.n}</b><span>+${r.xp} XP${hecho ? " · conseguido" : ""}</span></div></div>`;
}

// =====================================================================
//  D5 · FOTOS DE PROGRESO (en tu Drive, a través de tu Apps Script)
// =====================================================================
const VISTAS = [["frente", "Frente"], ["perfil", "Perfil"], ["espalda", "Espalda"]];
function ultimaFoto() { for (const k of sortedDays().reverse()) if (peek(k).fotos && Object.keys(peek(k).fotos).length) return k; return null; }
function fotosCard() {
  const u = ultimaFoto(), dias = u ? Math.round((dateOf(TODAY()) - dateOf(u)) / 864e5) : null;
  return `<div class="card"><h2>📸 Fotos de progreso <small>${u ? `última hace ${dias} días` : "1 vez al mes"}</small></h2>
    <div class="sub">${!u || dias >= 28 ? "Toca hacerte fotos: frente, perfil y espalda, con la misma luz y a la misma hora." : "Se guardan solo en tu Google Drive, en la carpeta «El Tigre · Fotos»."}</div>
    <div class="row" style="margin-top:10px"><button class="btn ghost grow" id="fotoNew">Hacer fotos</button><button class="btn ghost grow" id="fotoCmp">Comparar</button></div></div>`;
}
const urlApi = q => S.settings.url + (S.settings.url.includes("?") ? "&" : "?") + q + "&token=" + encodeURIComponent(S.settings.token);
function reduceImg(file, max = 1000) {
  return new Promise((ok, ko) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.78)); };
    img.onerror = ko; img.src = u;
  });
}
function bindFotos(root) {
  const nw = root.querySelector("#fotoNew"), cm = root.querySelector("#fotoCmp"); if (!nw) return;
  nw.onclick = () => {
    if (!S.settings.url) return toast("Conecta antes la app con Google (⚙️)");
    const k = TODAY();
    openSheet(`<h3>📸 Fotos de hoy</h3><div class="sub" style="margin-bottom:8px">Misma luz, misma hora (en ayunas), ropa ajustada o en ropa interior. Se suben a tu Drive.</div>
      ${VISTAS.map(([v, l]) => `<label class="btn ghost wide" style="margin-top:8px">${(peek(k).fotos || {})[v] ? "✓ " : ""}${l}<input type="file" accept="image/*" capture="environment" data-foto="${v}" hidden></label>`).join("")}
      <div class="sub" id="foMsg" style="margin-top:8px"></div><button class="btn ghost wide" id="foC" style="margin-top:10px">Cerrar</button>`, r => {
      r.querySelector("#foC").onclick = closeSheet;
      r.querySelectorAll("[data-foto]").forEach(inp => inp.onchange = async () => {
        const f = inp.files[0]; if (!f) return; const msg = r.querySelector("#foMsg"); msg.textContent = "Subiendo…";
        try {
          const data = await reduceImg(f);
          const j = await call(S.settings.url, { method: "POST", body: JSON.stringify({ token: S.settings.token, action: "foto", fecha: k, vista: inp.dataset.foto, data }) }, 60000);
          if (!j.ok) throw new Error(j.error === "accion" ? "Actualiza Code.gs (nueva versión)" : j.error);
          const d = day(k); d.fotos = d.fotos || {}; d.fotos[inp.dataset.foto] = j.id || true; save(k);
          inp.parentNode.firstChild.textContent = "✓ "; msg.textContent = "Subida ✓"; renderTigre();
        } catch (e) { msg.textContent = "No se pudo subir: " + e.message; }
      });
    });
  };
  cm.onclick = async () => {
    if (!S.settings.url) return toast("Conecta antes la app con Google (⚙️)");
    openSheet(`<h3>📸 Comparar</h3><div class="sub" id="cmMsg">Cargando tus fotos…</div><div id="cmBox"></div><button class="btn ghost wide" id="cmC" style="margin-top:10px">Cerrar</button>`, async r => {
      r.querySelector("#cmC").onclick = closeSheet;
      try {
        const j = await call(urlApi("action=fotos"));
        if (!j.ok) throw new Error(j.error === "accion" ? "Actualiza Code.gs (nueva versión)" : j.error);
        const fs = j.fotos || []; if (!fs.length) { r.querySelector("#cmMsg").textContent = "Aún no hay fotos."; return; }
        const fechas = [...new Set(fs.map(x => x.fecha))].sort();
        let vista = "frente", a = fechas[0], b = fechas[fechas.length - 1];
        const pinta = async () => {
          r.querySelector("#cmMsg").innerHTML = `${chips("cmv", VISTAS, vista)}<div class="row" style="gap:8px;margin-top:8px"><select id="cmA">${fechas.map(f => `<option ${f === a ? "selected" : ""}>${f}</option>`).join("")}</select><select id="cmB">${fechas.map(f => `<option ${f === b ? "selected" : ""}>${f}</option>`).join("")}</select></div>`;
          r.querySelectorAll("[data-cmv]").forEach(x => x.onclick = () => { vista = x.dataset.cmv; pinta(); });
          r.querySelector("#cmA").onchange = e => { a = e.target.value; pinta(); }; r.querySelector("#cmB").onchange = e => { b = e.target.value; pinta(); };
          const box = r.querySelector("#cmBox"); box.innerHTML = `<div class="cmp"><div>…</div><div>…</div></div>`;
          const img = async f => { const x = fs.find(z => z.fecha === f && z.vista === vista); if (!x) return `<div class="sub">Sin foto</div>`; const q = await call(urlApi("action=foto&id=" + encodeURIComponent(x.id)), {}, 60000); return q.ok ? `<img src="${q.data}" alt="${vista} ${f}">` : "Error"; };
          const [ia, ib] = await Promise.all([img(a), img(b)]);
          box.innerHTML = `<div class="cmp"><div>${ia}<span>${a}</span></div><div>${ib}<span>${b}</span></div></div>`;
        };
        pinta();
      } catch (e) { r.querySelector("#cmMsg").textContent = "No se pudieron cargar: " + e.message; }
    });
  };
}

// =====================================================================
//  E3 · IMPORTAR LA SESIÓN DE POLAR (CSV o TCX exportado de Polar Flow)
// =====================================================================
function parsePolar(txt) {
  let hr = [], seg = 1, kcal = null, dur = null;
  if (/<TrainingCenterDatabase/i.test(txt)) {
    const x = new DOMParser().parseFromString(txt, "application/xml");
    const tps = [...x.getElementsByTagName("Trackpoint")].map(t => ({ t: Date.parse((t.getElementsByTagName("Time")[0] || {}).textContent), h: +(((t.getElementsByTagName("HeartRateBpm")[0] || {}).getElementsByTagName?.("Value")[0] || {}).textContent) })).filter(p => p.h > 0 && p.t);
    hr = tps.map(p => p.h); if (tps.length > 1) seg = (tps[tps.length - 1].t - tps[0].t) / 1000 / (tps.length - 1);
    const c = [...x.getElementsByTagName("Calories")].reduce((a, b) => a + (+b.textContent || 0), 0); if (c) kcal = c;
    const tt = [...x.getElementsByTagName("TotalTimeSeconds")].reduce((a, b) => a + (+b.textContent || 0), 0); if (tt) dur = tt / 60;
  } else {
    const L = txt.split(/\r?\n/).map(l => l.split(","));
    const hi = L.findIndex(r => r.some(c => /^Name$/i.test(c.trim())));
    if (hi >= 0 && L[hi + 1]) { const H = L[hi].map(c => c.trim()), V = L[hi + 1]; const g = n => V[H.findIndex(h => h.toLowerCase().startsWith(n))];
      kcal = parseNum(g("calories")); const d = (g("duration") || "").split(":").map(Number); if (d.length === 3 && d.every(n => !isNaN(n))) dur = d[0] * 60 + d[1] + d[2] / 60; }
    const si = L.findIndex(r => r.some(c => /HR \(bpm\)/i.test(c)));
    if (si >= 0) { const H = L[si].map(c => c.trim()), ih = H.findIndex(h => /HR \(bpm\)/i.test(h)), ir = H.findIndex(h => /sample rate/i.test(h));
      for (const r of L.slice(si + 1)) { const v = +r[ih]; if (v > 0) hr.push(v); if (ir >= 0 && +r[ir] > 0) seg = +r[ir]; } }
  }
  if (!hr.length) return null;
  const min = dur || hr.length * seg / 60, fcm = Math.round(media(hr)), fcx = Math.max(...hr), M = fcMax();
  const zonas = [0, 0, 0, 0, 0]; hr.forEach(h => { const p = h / M * 100; const z = p >= 90 ? 4 : p >= 80 ? 3 : p >= 70 ? 2 : p >= 60 ? 1 : p >= 50 ? 0 : -1; if (z >= 0) zonas[z] += seg / 60; });
  const edwards = Math.round(zonas.reduce((a, m, i) => a + m * (i + 1), 0));
  const paso = Math.max(1, Math.floor(hr.length / 60)), curva = []; for (let i = 0; i < hr.length; i += paso) curva.push(Math.round(media(hr.slice(i, i + paso))));
  return { min: Math.round(min), fcm, fcx, kcal: kcal ? Math.round(kcal) : null, zonas: zonas.map(z => Math.round(z)), edwards, curva, fuente: "polar" };
}
function zonasHTML(z) {
  const tot = z.reduce((a, b) => a + b, 0) || 1, col = ["var(--gray)", "var(--water)", "var(--ok)", "var(--acc)", "var(--bad)"], n = ["Z1", "Z2", "Z3", "Z4", "Z5"];
  return `<div class="zbar">${z.map((m, i) => m ? `<i style="width:${m / tot * 100}%;background:${col[i]}"></i>` : "").join("")}</div><div class="sub" style="font-size:12px">${z.map((m, i) => m ? `${n[i]} ${m}′` : "").filter(Boolean).join(" · ")}</div>`;
}
function curvaHTML(c) {
  if (!c || c.length < 2) return ""; const mn = Math.min(...c) - 5, mx = Math.max(...c) + 5;
  return `<svg viewBox="0 0 300 60" width="100%" height="60"><path d="${c.map((v, i) => `${i ? "L" : "M"}${(i / (c.length - 1) * 300).toFixed(1)},${(60 - (v - mn) / (mx - mn) * 56 - 2).toFixed(1)}`).join("")}" fill="none" stroke="var(--bad)" stroke-width="1.5"/></svg>`;
}
function importarPolar(k, key) {
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".csv,.tcx,.txt,text/csv,text/plain,application/xml,application/vnd.garmin.tcx+xml";
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    const r = parsePolar(await f.text());
    if (!r) return toast("No encuentro pulsaciones en ese archivo (usa CSV o TCX de Polar Flow)");
    const h = day(k)[key] = { ...(peek(k)[key] || {}), ...r }; if (!r.kcal) delete h.kcal;
    if (key === "boxeoHR") day(k).boxeo = true; else { const G = day(k).gym = day(k).gym || {}; G.done = true; }
    save(k); closeSheet(); toast(`Sesión importada · ${r.min} min · FC media ${r.fcm}`); renderAll();
  };
  inp.click();
}

// =====================================================================
//  E1 · DATOS DE SALUD DEL IPHONE (Atajo → Apps Script → hoja «Salud»)
// =====================================================================
async function fetchSalud() {
  if (!S.settings.url || !navigator.onLine) return;
  try { const j = await call(urlApi("action=salud")); if (j.ok && j.salud) { S.salud = j.salud; localStorage.setItem(KEY, JSON.stringify(S)); renderTigre(); } } catch (e) {}
}
function saludLinea() {
  const h = (S.salud || {})[TODAY()] || (S.salud || {})[addDays(TODAY(), -1)];
  if (!h) return "";
  return `<div class="sub" style="margin-top:6px">📱 Salud del iPhone: ${[h.pasos != null ? `${Math.round(h.pasos).toLocaleString("es-ES")} pasos` : "", h.kcal_act != null ? `${Math.round(h.kcal_act)} kcal activas` : "", h.sueno_h != null ? `${fmt(+h.sueno_h, 1)} h de sueño` : ""].filter(Boolean).join(" · ")}</div>`;
}

// =====================================================================
//  D3 · REVISIÓN SEMANAL DE CLAUDE (llega el domingo por la noche)
// =====================================================================
async function fetchSemanal() {
  if (!S.settings.url || !navigator.onLine) return;
  try { const j = await call(urlApi("action=semanal")); if (j.ok && Array.isArray(j.semanal)) { S.semanal = j.semanal; localStorage.setItem(KEY, JSON.stringify(S)); renderTigre(); } } catch (e) {}
}
function semanalCard() {
  const s = (S.semanal || [])[0]; if (!s) return "";
  const dias = Math.round((dateOf(TODAY()) - dateOf(s.semana_fin || s.fecha || TODAY())) / 864e5);
  if (dias > 6) return "";
  return `<div class="card rep" style="border-left:5px solid var(--water)"><h2>🗒️ Revisión semanal <small>${esc(s.semana || "")}</small></h2>
    ${s.resumen ? `<p class="rtxt">${esc(s.resumen)}</p>` : ""}
    ${s.objetivo ? `<div class="reto"><b>🎯 Objetivo de esta semana</b><span>${esc(s.objetivo)}</span></div>` : ""}
    ${(s.puntos || []).length ? `<ul class="rules">${s.puntos.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}</div>`;
}
