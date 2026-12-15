/**
 * EL TIGRE · conexión con Google Sheets
 * Pega este código en Extensiones > Apps Script de tu Hoja de cálculo.
 * Antes de publicar, cambia CLAVE por una palabra secreta tuya
 * y pon la misma en los Ajustes de la app.
 */
const CLAVE = "CAMBIA-ESTA-CLAVE";
const HOJA = "Registro";
const CARPETA_REPORTES = "1uToNc8K763tCdsY56kVqPlpJ1b0LIBev"; // carpeta «El Tigre · Reportes» de tu Drive
const COLUMNAS = ["fecha", "peso", "agua_ml", "kcal", "proteina_g", "objetivo_kcal", "tipo_dia", "comidas", "dieta_ok", "extras",
  "boxeo", "pesas", "cintura", "cuello", "cadera", "pecho", "brazo", "muslo", "gemelo", "dominadas", "flexiones", "cooper_m", "xp", "json"];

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
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// La app envía los días que han cambiado
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.token !== CLAVE) return json_({ ok: false, error: "clave" });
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
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

// Reportes diarios que escribe Claude cada noche en la carpeta de Drive
function reportes_(n) {
  const porFecha = {};
  const it = DriveApp.getFolderById(CARPETA_REPORTES).getFiles();
  while (it.hasNext()) {
    const f = it.next(), m = f.getName().match(/^reporte-(\d{4}-\d{2}-\d{2})/);
    if (!m) continue;
    const prev = porFecha[m[1]];
    if (!prev || f.getLastUpdated() > prev.getLastUpdated()) porFecha[m[1]] = f;
  }
  return Object.keys(porFecha).sort().reverse().slice(0, n).map(k => {
    try { return JSON.parse(porFecha[k].getBlob().getDataAsString()); } catch (err) { return null; }
  }).filter(Boolean);
}

// La app pide todos los días (para recuperar datos en otro móvil) o los reportes
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.token !== CLAVE) return json_({ ok: false, error: "clave" });
  if (p.action === "reportes") return json_({ ok: true, reportes: reportes_(14) });
  const sh = hoja_();
  const n = sh.getLastRow();
  if (n < 2) return json_({ ok: true, rows: [] });
  const datos = sh.getRange(2, 1, n - 1, COLUMNAS.length).getDisplayValues();
  const rows = datos.map(r => { const o = {}; COLUMNAS.forEach((c, i) => (o[c] = r[i])); return o; });
  return json_({ ok: true, rows });
}
