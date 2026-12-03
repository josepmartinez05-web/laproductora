// Lee la hoja de planificación de Google Sheets (exportada como Excel) y saca los trabajos
// marcados en AMARILLO en la columna B (BOLO, ESPOT, PODCAST, DIRECTE...).
//
// Columnas de la hoja:
//   A QUI (responsable) · B tipo (amarillo) · C HORA · D NOM TEMA · E POBLE
//   F GRAVA (equipo) · G CAM (material) · H OBSERVACIONS · I fecha
// Las filas de cabecera de cada día llevan en A: "dijous 3 de desembre del 2026 ▶ ..."
const ExcelJS = require('exceljs');

const MESES = {
  gener: 1, febrer: 2, 'març': 3, marc: 3, abril: 4, maig: 5, juny: 6, juliol: 7, agost: 8, setembre: 9, octubre: 10, novembre: 11, desembre: 12,
  // por si alguna fecha está en castellano
  enero: 1, febrero: 2, marzo: 3, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, noviembre: 11, diciembre: 12,
};
const AMARILLOS = new Set(['FFFFFF00', 'FFFF00']);

// Saca el ID de la hoja de un enlace de Google Sheets (o lo devuelve si ya es un ID)
function idHoja(texto) {
  const t = String(texto || '').trim();
  const m = t.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{20,})/);
  if (m) return m[1];
  return /^[a-zA-Z0-9_-]{20,}$/.test(t) ? t : null;
}
function gidHoja(texto) {
  const m = String(texto || '').match(/[#?&]gid=(\d+)/);
  return m ? m[1] : null;
}

const pad = (n) => String(n).padStart(2, '0');
function fechaDe(v) {
  if (v instanceof Date && !isNaN(v)) return `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}-${pad(v.getUTCDate())}`;
  const m = String(v || '').toLowerCase().match(/(\d{1,2})\s+de\s+([a-zçà]+)\s+del?\s+(\d{4})/);
  if (!m || !MESES[m[2]]) return null;
  return `${m[3]}-${pad(MESES[m[2]])}-${pad(+m[1])}`;
}

// Texto de una celda tal y como se ve
function texto(cell) {
  let v = cell.value;
  if (v == null) return '';
  if (v instanceof Date) {
    // horas guardadas como fecha (12:30:00)
    if (v.getUTCFullYear() < 1901) return `${v.getUTCHours()}:${pad(v.getUTCMinutes())}h`;
    return fechaDe(v);
  }
  if (typeof v === 'object') {
    if (v.richText) return v.richText.map((r) => r.text).join('');
    if (v.text != null) return typeof v.text === 'object' && v.text.richText ? v.text.richText.map((r) => r.text).join('') : String(v.text);
    if (v.result != null) return v.result instanceof Date ? fechaDe(v.result) : String(v.result);
    if (v.hyperlink) return v.hyperlink;
    return '';
  }
  if (typeof v === 'number' && v > 0 && v < 1) {
    // hora como fracción de día
    const min = Math.round(v * 24 * 60);
    return `${Math.floor(min / 60)}:${pad(min % 60)}h`;
  }
  return String(v);
}
const limpio = (s) => String(s || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
function enlaceDe(cell) {
  const v = cell.value;
  if (v && typeof v === 'object' && v.hyperlink) return v.hyperlink;
  const m = texto(cell).match(/https?:\/\/\S+/);
  return m ? m[0] : '';
}
function esAmarillo(cell) {
  const f = cell.fill;
  if (!f || f.type !== 'pattern' || f.pattern !== 'solid' || !f.fgColor) return false;
  return AMARILLOS.has(String(f.fgColor.argb || '').toUpperCase());
}

function hash(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

// buffer: contenido del .xlsx. Devuelve { hoja, eventos: [...] }
async function leerEventos(buffer, gid) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  // La pestaña de planificación: la primera (o la que se llame "Planning...")
  const ws = wb.worksheets.find((w) => /planning/i.test(w.name)) || wb.worksheets[0];
  const eventos = [];
  const vistos = new Map();
  let fechaActual = null;
  ws.eachRow({ includeEmpty: false }, (row) => {
    const c = (n) => row.getCell(n);
    const a = texto(c(1));
    const f = fechaDe(a);
    if (f && /\d{4}/.test(a)) fechaActual = f;
    const b = c(2);
    if (!esAmarillo(b)) return;
    const fecha = fechaDe(texto(c(9))) || fechaActual;
    if (!fecha) return;
    const ev = {
      fecha,
      tipo: limpio(texto(b)) || 'Trabajo',
      responsable: limpio(f ? '' : a),
      hora: limpio(texto(c(3))),
      nombre: limpio(texto(c(4))),
      poblacion: limpio(texto(c(5))),
      equipo: limpio(texto(c(6))),
      material: limpio(texto(c(7))),
      observaciones: limpio(texto(c(8))),
      enlace: enlaceDe(c(8)) || enlaceDe(c(4)),
    };
    if (!ev.nombre && !ev.poblacion && !ev.hora && !ev.equipo) return;
    const base = hash([ev.fecha, ev.tipo, ev.nombre, ev.hora].join('|'));
    const n = (vistos.get(base) || 0) + 1;
    vistos.set(base, n);
    ev.id = base + (n > 1 ? '-' + n : '');
    eventos.push(ev);
  });
  eventos.sort((x, y) => (x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : 0));
  return { hoja: ws.name, eventos };
}

module.exports = { idHoja, gidHoja, leerEventos, fechaDe };
