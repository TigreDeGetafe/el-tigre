/**
 * EL TIGRE · conexión con Google Sheets (versión 8)
 * Pega este código en Extensiones > Apps Script de tu Hoja de cálculo.
 * Antes de publicar, cambia CLAVE por tu palabra secreta (la misma que en los Ajustes de la app).
 * Después de pegarlo: Implementar > Gestionar implementaciones > ✏️ > Versión: Nueva versión > Implementar.
 */
const CLAVE = "CAMBIA-ESTA-CLAVE";
const HOJA = "Registro";
const HOJA_SALUD = "Salud";
const CARPETA_REPORTES = "1uToNc8K763tCdsY56kVqPlpJ1b0LIBev"; // carpeta «El Tigre · Reportes» de tu Drive
const NOMBRE_CARPETA_FOTOS = "El Tigre · Fotos";              // se crea sola la primera vez
const COLUMNAS = ["fecha", "peso", "agua_ml", "kcal", "proteina_g", "objetivo_kcal", "tipo_dia", "comidas", "dieta_ok", "extras",
  "boxeo", "pesas", "cintura", "cuello", "cadera", "pecho", "brazo", "muslo", "gemelo", "dominadas", "flexiones", "cooper_m", "xp", "json"];
const COLUMNAS_SALUD = ["fecha", "pasos", "kcal_act", "sueno_h", "fc_reposo", "actualizado"];
const ZONA = "Europe/Madrid";

function hoja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(HOJA);
  if (!sh) {
    sh = ss.insertSheet(HOJA);
    sh.appendRow(COLUMNAS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COLUMNAS.length).setFontWeight("bold");
    sh.getRange("A:A").setNumberFormat("@"); // fecha como texto AAAA-MM-DD
  }
  if (sh.getIndex() !== 1) { ss.setActiveSheet(sh); ss.moveActiveSheet(1); } // Registro, la primera pestaña
  return sh;
}
function hojaSalud_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(HOJA_SALUD);
  if (!sh) {
    sh = ss.insertSheet(HOJA_SALUD);
    sh.appendRow(COLUMNAS_SALUD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COLUMNAS_SALUD.length).setFontWeight("bold");
    sh.getRange("A:A").setNumberFormat("@");
  }
  return sh;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function hoy_() { return Utilities.formatDate(new Date(), ZONA, "yyyy-MM-dd"); }
function numero_(v) {
  if (v === null || v === undefined || v === "") return "";
  if (typeof v === "number") return isFinite(v) ? v : "";
  let t = String(v).replace(/[^\d,.\-]/g, "");
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");      // 9.876,5 (formato español)
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, "");                     // 9,876.5 (formato inglés)
  else t = t.replace(",", ".");
  const n = parseFloat(t);
  return isFinite(n) ? n : "";
}
function carpetaFotos_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("FOTOS_ID");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder(NOMBRE_CARPETA_FOTOS);
  props.setProperty("FOTOS_ID", f.getId());
  return f;
}

// ---------------------------------------------------------------------
//  POST: la app guarda días y fotos; el Atajo del iPhone guarda «Salud»
// ---------------------------------------------------------------------
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.token !== CLAVE) return json_({ ok: false, error: "clave" });
    const accion = body.action || "save";
    if (accion === "save") return guardarDias_(body);
    if (accion === "foto") return guardarFoto_(body);
    if (accion === "salud") return guardarSalud_(body);
    return json_({ ok: false, error: "accion" });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}
function guardarDias_(body) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = hoja_();
    const n = sh.getLastRow();
    const fechas = n > 1 ? sh.getRange(2, 1, n - 1, 1).getDisplayValues().map(r => r[0]) : [];
    (body.rows || []).forEach(row => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(row.fecha)) return;
      const valores = [COLUMNAS.map(c => (row[c] === undefined ? "" : row[c]))];
      const i = fechas.indexOf(row.fecha);
      if (i >= 0) sh.getRange(i + 2, 1, 1, COLUMNAS.length).setValues(valores);
      else { sh.appendRow(valores[0]); fechas.push(row.fecha); }
    });
    if (sh.getLastRow() > 2) sh.getRange(2, 1, sh.getLastRow() - 1, COLUMNAS.length).sort({ column: 1, ascending: true });
  } finally { lock.releaseLock(); }
  return json_({ ok: true });
}
function guardarFoto_(body) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.fecha) || !/^(frente|perfil|espalda)$/.test(body.vista)) return json_({ ok: false, error: "datos" });
  const m = String(body.data || "").match(/^data:image\/jpeg;base64,(.+)$/);
  if (!m) return json_({ ok: false, error: "imagen" });
  const carpeta = carpetaFotos_(), nombre = "foto-" + body.fecha + "-" + body.vista + ".jpg";
  const viejas = carpeta.getFilesByName(nombre);
  while (viejas.hasNext()) viejas.next().setTrashed(true);
  const f = carpeta.createFile(Utilities.newBlob(Utilities.base64Decode(m[1]), "image/jpeg", nombre));
  return json_({ ok: true, id: f.getId() });
}
function guardarSalud_(body) {
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(body.fecha || "") ? body.fecha : hoy_();
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = hojaSalud_(), n = sh.getLastRow();
    const fechas = n > 1 ? sh.getRange(2, 1, n - 1, 1).getDisplayValues().map(r => r[0]) : [];
    const fila = [fecha, numero_(body.pasos), numero_(body.kcal_act), numero_(body.sueno_h), numero_(body.fc_reposo), new Date()];
    const i = fechas.indexOf(fecha);
    if (i >= 0) sh.getRange(i + 2, 1, 1, fila.length).setValues([fila]); else sh.appendRow(fila);
  } finally { lock.releaseLock(); }
  return json_({ ok: true, fecha: fecha });
}

// ---------------------------------------------------------------------
//  Lectura de los reportes que deja Claude en Drive
// ---------------------------------------------------------------------
function jsonsDe_(prefijo, n) {
  const porFecha = {}, re = new RegExp("^" + prefijo + "-(\\d{4}-\\d{2}-\\d{2})");
  const it = DriveApp.getFolderById(CARPETA_REPORTES).getFiles();
  while (it.hasNext()) {
    const f = it.next(), m = f.getName().match(re);
    if (!m) continue;
    const prev = porFecha[m[1]];
    if (!prev || f.getLastUpdated() > prev.getLastUpdated()) porFecha[m[1]] = f;
  }
  return Object.keys(porFecha).sort().reverse().slice(0, n).map(k => {
    try { return JSON.parse(porFecha[k].getBlob().getDataAsString()); } catch (err) { return null; }
  }).filter(Boolean);
}
function reportes_(n) { return jsonsDe_("reporte", n); }

// ---------------------------------------------------------------------
//  GET: la app pide días, reportes, revisión semanal, datos de Salud y fotos
// ---------------------------------------------------------------------
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.token !== CLAVE) return json_({ ok: false, error: "clave" });
  if (p.action === "reportes") return json_({ ok: true, reportes: reportes_(14) });
  if (p.action === "semanal") return json_({ ok: true, semanal: jsonsDe_("semanal", 4) });
  if (p.action === "salud") {
    const sh = hojaSalud_(), n = sh.getLastRow(), out = {};
    if (n > 1) sh.getRange(2, 1, n - 1, 5).getDisplayValues().slice(-60).forEach(r => {
      out[r[0]] = { pasos: numero_(r[1]) === "" ? null : numero_(r[1]), kcal_act: numero_(r[2]) === "" ? null : numero_(r[2]), sueno_h: numero_(r[3]) === "" ? null : numero_(r[3]), fc_reposo: numero_(r[4]) === "" ? null : numero_(r[4]) };
    });
    return json_({ ok: true, salud: out });
  }
  if (p.action === "fotos") {
    const out = [], it = carpetaFotos_().getFiles();
    while (it.hasNext()) { const f = it.next(), m = f.getName().match(/^foto-(\d{4}-\d{2}-\d{2})-(frente|perfil|espalda)\.jpg$/); if (m) out.push({ id: f.getId(), fecha: m[1], vista: m[2] }); }
    return json_({ ok: true, fotos: out });
  }
  if (p.action === "foto") {
    const f = DriveApp.getFileById(p.id), carpeta = carpetaFotos_();
    const dentro = f.getParents().hasNext() && f.getParents().next().getId() === carpeta.getId();
    if (!dentro) return json_({ ok: false, error: "foto" }); // solo fotos de la carpeta de El Tigre
    return json_({ ok: true, data: "data:image/jpeg;base64," + Utilities.base64Encode(f.getBlob().getBytes()) });
  }
  const sh = hoja_();
  const n = sh.getLastRow();
  if (n < 2) return json_({ ok: true, rows: [] });
  const datos = sh.getRange(2, 1, n - 1, COLUMNAS.length).getDisplayValues();
  const rows = datos.map(r => { const o = {}; COLUMNAS.forEach((c, i) => (o[c] = r[i])); return o; });
  return json_({ ok: true, rows });
}
