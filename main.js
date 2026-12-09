const { app, BrowserWindow, ipcMain, dialog, shell, net, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const { buscarImagenes, descargarImagen } = require('./imageSearch');
const { autoUpdater } = require('electron-updater');

const URL_DESCARGAS = 'https://github.com/josepmartinez05-web/laproductora/releases/latest';

// ---------- Dónde se guardan los datos ----------
// Por defecto en el ordenador. Si el usuario elige una carpeta compartida (Google Drive, OneDrive, Dropbox…)
// todas las instalaciones de la app que apunten a esa carpeta comparten el mismo material y presupuestos.
const NOMBRE_COMPARTIDO = 'LaProductora-datos.json';
const configFile = () => path.join(app.getPath('userData'), 'config.json');
function leerConfig() {
  try {
    return JSON.parse(fs.readFileSync(configFile(), 'utf8'));
  } catch (_) {
    return {};
  }
}
function guardarConfig(cfg) {
  fs.mkdirSync(path.dirname(configFile()), { recursive: true });
  fs.writeFileSync(configFile(), JSON.stringify(cfg, null, 2), 'utf8');
}
const localFile = () => path.join(app.getPath('userData'), 'datos.json');
const dataFile = () => {
  const cfg = leerConfig();
  return cfg.carpetaCompartida ? path.join(cfg.carpetaCompartida, NOMBRE_COMPARTIDO) : localFile();
};

let ultimoContenido = null; // lo último que esta app leyó o escribió
function leerDatos(file = dataFile()) {
  if (!fs.existsSync(file)) return null;
  const txt = fs.readFileSync(file, 'utf8');
  const data = JSON.parse(txt);
  if (file === dataFile()) ultimoContenido = txt;
  return data;
}
function escribirDatos(data, file = dataFile()) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const txt = JSON.stringify(data, null, 2);
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, txt, 'utf8');
  fs.renameSync(tmp, file);
  if (file === dataFile()) ultimoContenido = txt;
}

// Une dos versiones: mantiene lo de esta app y añade lo que se creó en otro ordenador
function unirPorId(local = [], otro = []) {
  const ids = new Set(local.map((x) => x.id));
  return local.concat(otro.filter((x) => x && x.id && !ids.has(x.id)));
}

// Vigilar cambios hechos desde otros ordenadores
let vigilado = null;
let ultimoAvisado = null;
function vigilar() {
  if (vigilado) fs.unwatchFile(vigilado);
  vigilado = dataFile();
  fs.watchFile(vigilado, { interval: 2500 }, () => {
    try {
      if (!fs.existsSync(vigilado)) return;
      const txt = fs.readFileSync(vigilado, 'utf8');
      if (txt === ultimoContenido || txt === ultimoAvisado) return;
      JSON.parse(txt); // si el archivo está a medio sincronizar, fallará y se reintentará
      ultimoAvisado = txt;
      // la app decide cuándo recargar (no interrumpe si estás editando)
      if (win && !win.isDestroyed()) win.webContents.send('data:externo');
    } catch (_) {
      /* archivo incompleto: esperar al siguiente aviso */
    }
  });
}

// Migrar datos de la versión anterior ("Presupuestos Audiovisual") si existen
function migrarDatosAntiguos() {
  try {
    const viejo = path.join(app.getPath('appData'), 'Presupuestos Audiovisual', 'datos.json');
    if (!fs.existsSync(dataFile()) && fs.existsSync(viejo)) {
      fs.mkdirSync(path.dirname(dataFile()), { recursive: true });
      fs.copyFileSync(viejo, dataFile());
    }
  } catch (e) {
    console.error('No se pudieron migrar los datos antiguos', e);
  }
}
let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 650,
    title: 'LaProductora',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#f4f5f8',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      // Solo para pruebas: LP_EMULADOR=host:puertoAuth:puertoFirestore usa el emulador de Firebase
      additionalArguments: process.env.LP_EMULADOR ? ['--lp-emulador=' + process.env.LP_EMULADOR] : [],
    },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

ipcMain.handle('data:load', () => {
  try {
    return leerDatos();
  } catch (e) {
    console.error(e);
  }
  return null;
});

ipcMain.handle('data:save', (_e, data) => {
  const file = dataFile();
  // Si otro ordenador ha cambiado el archivo y aún no lo habíamos leído, no perder lo suyo
  let unidos = null;
  try {
    if (fs.existsSync(file)) {
      const txt = fs.readFileSync(file, 'utf8');
      if (ultimoContenido !== null && txt !== ultimoContenido) {
        const otro = JSON.parse(txt);
        data.materiales = unirPorId(data.materiales, otro.materiales);
        data.presupuestos = unirPorId(data.presupuestos, otro.presupuestos);
        unidos = data;
      }
    }
  } catch (_) {
    /* si no se puede leer, guardar igualmente */
  }
  escribirDatos(data, file);
  return unidos; // si se han unido datos, la app los recarga
});

// ---------- Carpeta compartida ----------
ipcMain.handle('share:info', () => {
  const cfg = leerConfig();
  return { carpeta: cfg.carpetaCompartida || null, archivo: dataFile() };
});

ipcMain.handle('share:elegir', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Elige la carpeta compartida (Google Drive, OneDrive, Dropbox…)',
    properties: ['openDirectory', 'createDirectory'],
  });
  if (canceled || !filePaths[0]) return null;
  const carpeta = filePaths[0];
  return { carpeta, existe: fs.existsSync(path.join(carpeta, NOMBRE_COMPARTIDO)) };
});

// modo: 'usar' = cargar los datos que ya hay en la carpeta; 'subir' = copiar ahí los datos de este ordenador
ipcMain.handle('share:activar', (_e, { carpeta, modo, datosActuales }) => {
  const file = path.join(carpeta, NOMBRE_COMPARTIDO);
  if (modo === 'subir' || !fs.existsSync(file)) escribirDatos(datosActuales, file);
  const cfg = leerConfig();
  cfg.carpetaCompartida = carpeta;
  guardarConfig(cfg);
  // copia local de seguridad
  try {
    escribirDatos(datosActuales, localFile());
  } catch (_) {}
  ultimoContenido = null;
  const data = leerDatos();
  vigilar();
  return data;
});

ipcMain.handle('share:desactivar', (_e, datosActuales) => {
  const cfg = leerConfig();
  delete cfg.carpetaCompartida;
  guardarConfig(cfg);
  escribirDatos(datosActuales, localFile());
  vigilar();
  return true;
});

ipcMain.handle('share:abrir', () => shell.showItemInFolder(dataFile()));

ipcMain.handle('backup:export', async (_e, data) => {
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Exportar copia de seguridad',
    defaultPath: `copia-laproductora-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (canceled || !filePath) return false;
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  return true;
});

ipcMain.handle('backup:import', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Importar copia de seguridad',
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile'],
  });
  if (canceled || !filePaths[0]) return null;
  return JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
});

ipcMain.handle('pdf:export', async (_e, { html, fileName }) => {
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Guardar presupuesto en PDF',
    defaultPath: fileName,
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (canceled || !filePath) return false;
  const pdfWin = new BrowserWindow({ show: false, webPreferences: { javascript: false } });
  try {
    await cargarHtml(pdfWin, html);
    const pdf = await pdfWin.webContents.printToPDF({ pageSize: 'A4', printBackground: true });
    fs.writeFileSync(filePath, pdf);
    return true;
  } finally {
    await cerrarVentana(pdfWin);
  }
});

// Cerrar la ventana oculta y esperar a que se cierre del todo (si no, el siguiente PDF puede fallar)
function cerrarVentana(ventana) {
  if (ventana.isDestroyed()) return Promise.resolve();
  return new Promise((resolve) => {
    ventana.once('closed', resolve);
    ventana.close();
    setTimeout(() => {
      if (!ventana.isDestroyed()) ventana.destroy();
      resolve();
    }, 5000);
  });
}

// Carga un documento HTML en una ventana oculta. Se usa un archivo temporal y no una URL
// "data:", porque los documentos con muchas fotos (el dossier) pasan del límite de 2 MB de las URL.
async function cargarHtml(ventana, html) {
  const tmp = path.join(app.getPath('temp'), `laproductora-doc-${process.pid}-${Date.now()}.html`);
  fs.writeFileSync(tmp, html, 'utf8');
  try {
    await ventana.loadFile(tmp);
  } finally {
    fs.rm(tmp, { force: true }, () => {});
  }
}

// Imprimir un documento: abre el diálogo de impresión del sistema (elegir impresora, copias…)
ipcMain.handle('doc:print', async (_e, { html, titulo }) => {
  const printWin = new BrowserWindow({ show: false, title: titulo || 'LaProductora', webPreferences: { javascript: false } });
  try {
    await cargarHtml(printWin, html);
    const resultado = await new Promise((resolve) => {
      printWin.webContents.print({ silent: false, printBackground: true, pageSize: 'A4' }, (ok, motivo) =>
        resolve({ ok, motivo: motivo || '' })
      );
    });
    return resultado;
  } finally {
    await cerrarVentana(printWin);
  }
});

// Buscar fotos de producto en internet y descargar la elegida
ipcMain.handle('image:search', (_e, query) => buscarImagenes(net.fetch, query));
ipcMain.handle('image:fetch', (_e, url) => {
  if (!/^https?:\/\//i.test(url)) throw new Error('URL no válida');
  return descargarImagen(net.fetch, url);
});

// ---------- Precio del combustible en España (Ministerio, geoportal de gasolineras) ----------
// Media de todas las gasolineras de España. Gasóleo A = producto 4, Gasolina 95 E5 = producto 1.
const API_CARBURANTES = 'https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/';
const precioNum = (v) => {
  const n = parseFloat(String(v || '').replace(',', '.'));
  return n > 0.5 && n < 4 ? n : null;
};
function mediaPrecios(lista, campos) {
  const vals = [];
  for (const e of lista || []) {
    for (const c of campos) {
      const n = precioNum(e[c]);
      if (n) {
        vals.push(n);
        break;
      }
    }
  }
  if (vals.length < 50) return null; // respuesta incompleta: no fiarse
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 1000) / 1000;
}
async function jsonCarburantes(ruta) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 60000);
  try {
    const r = await net.fetch(API_CARBURANTES + ruta, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}
ipcMain.handle('combustible:precios', async () => {
  let gasoleo = null;
  let gasolina = null;
  let fecha = '';
  try {
    const [a, b] = await Promise.all([jsonCarburantes('FiltroProducto/4'), jsonCarburantes('FiltroProducto/1')]);
    gasoleo = mediaPrecios(a.ListaEESSPrecio, ['PrecioProducto', 'Precio Gasoleo A']);
    gasolina = mediaPrecios(b.ListaEESSPrecio, ['PrecioProducto', 'Precio Gasolina 95 E5']);
    fecha = a.Fecha || b.Fecha || '';
  } catch (e) {
    console.warn('Precios por producto no disponibles', e.message);
  }
  if (!gasoleo || !gasolina) {
    // Alternativa: el listado completo trae todos los precios de cada gasolinera
    const t = await jsonCarburantes('');
    gasoleo = gasoleo || mediaPrecios(t.ListaEESSPrecio, ['Precio Gasoleo A']);
    gasolina = gasolina || mediaPrecios(t.ListaEESSPrecio, ['Precio Gasolina 95 E5']);
    fecha = fecha || t.Fecha || '';
  }
  if (!gasoleo || !gasolina) throw new Error('No se han podido leer los precios');
  return { gasoleo, gasolina, fecha };
});

// ---------- Calendario: hoja de planificación de Google Sheets ----------
// Se descarga como Excel (así se ven los colores) y se sacan los trabajos marcados en amarillo.
const calendario = require('./calendario');

// ---------- Avisos al móvil (notificaciones push) ----------
// El ordenador envía los avisos del día antes a los móviles que los han activado.
const webpush = require('web-push');
ipcMain.handle('push:claves', () => webpush.generateVAPIDKeys());
ipcMain.handle('push:enviar', async (_e, { subs, vapid, avisos }) => {
  webpush.setVapidDetails('https://josepmartinez05-web.github.io/laproductora/', vapid.publicKey, vapid.privateKey);
  const caducadas = [];
  let enviados = 0;
  const errores = [];
  for (const [id, sub] of Object.entries(subs || {})) {
    for (const aviso of avisos) {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(aviso), { TTL: 12 * 3600 });
        enviados++;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) {
          caducadas.push(id);
          break;
        }
        errores.push((e.statusCode || '') + ' ' + (e.body || e.message || e));
      }
    }
  }
  return { enviados, caducadas, errores };
});
// Aviso en el propio ordenador (notificación de Windows)
ipcMain.handle('aviso:local', (_e, { titulo, cuerpo, dia }) => {
  if (!Notification.isSupported()) return false;
  const n = new Notification({ title: titulo, body: cuerpo, icon: path.join(__dirname, 'build', 'icon.png') });
  n.on('click', () => {
    if (!win || win.isDestroyed()) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    win.webContents.send('aviso:abrir', dia);
  });
  n.show();
  return true;
});
ipcMain.handle('calendario:leer', async (_e, enlace) => {
  const id = calendario.idHoja(enlace);
  if (!id) throw new Error('El enlace de la hoja no es válido');
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 90000);
  try {
    const r = await net.fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`, { signal: ctrl.signal });
    if (r.status === 401 || r.status === 403 || r.status === 404) {
      throw new Error('No se puede abrir la hoja. Compártela como «Cualquier persona con el enlace: lector».');
    }
    if (!r.ok) throw new Error('Google respondió ' + r.status);
    const tipo = r.headers.get('content-type') || '';
    if (/text\/html/i.test(tipo)) throw new Error('No se puede abrir la hoja. Compártela como «Cualquier persona con el enlace: lector».');
    const buf = Buffer.from(await r.arrayBuffer());
    return await calendario.leerEventos(buf);
  } finally {
    clearTimeout(t);
  }
});

// Abrir búsqueda de imágenes en el navegador del usuario
ipcMain.handle('open:external', (_e, url) => {
  if (/^https:\/\//i.test(url)) shell.openExternal(url);
});

// ---------- Actualizaciones automáticas (GitHub Releases) ----------
// Windows: descarga la nueva versión en segundo plano y pregunta si reiniciar.
// Mac: Apple no permite instalarla sola sin firma, así que avisa y abre la página de descarga.
let estadoActualizacion = { estado: 'inactivo' };
function avisarEstado(e) {
  estadoActualizacion = e;
  if (win && !win.isDestroyed()) win.webContents.send('update:estado', e);
}
const puedeAutoinstalar = process.platform === 'win32';

function configurarActualizaciones() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = puedeAutoinstalar;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => avisarEstado({ estado: 'buscando' }));
  autoUpdater.on('update-not-available', () => avisarEstado({ estado: 'al-dia' }));
  autoUpdater.on('download-progress', (p) => avisarEstado({ estado: 'descargando', porcentaje: Math.round(p.percent || 0) }));
  autoUpdater.on('error', (err) => avisarEstado({ estado: 'error', mensaje: String((err && err.message) || err).slice(0, 200) }));
  autoUpdater.on('update-available', async (info) => {
    avisarEstado({ estado: puedeAutoinstalar ? 'descargando' : 'disponible', version: info.version, porcentaje: 0 });
    if (!puedeAutoinstalar) {
      const r = await dialog.showMessageBox(win, {
        type: 'info',
        title: 'Nueva versión de LaProductora',
        message: `Hay una nueva versión de LaProductora (${info.version}).`,
        detail: 'Descárgala e instálala encima de la actual. Tus datos no se pierden.',
        buttons: ['Descargar', 'Más tarde'],
        defaultId: 0,
      });
      if (r.response === 0) shell.openExternal(URL_DESCARGAS);
    }
  });
  autoUpdater.on('update-downloaded', async (info) => {
    avisarEstado({ estado: 'lista', version: info.version });
    const r = await dialog.showMessageBox(win, {
      type: 'info',
      title: 'Actualización lista',
      message: `La nueva versión de LaProductora (${info.version}) está lista.`,
      detail: '¿Quieres reiniciar la app ahora para actualizarla? Si eliges "Más tarde", se instalará al cerrarla.',
      buttons: ['Reiniciar y actualizar', 'Más tarde'],
      defaultId: 0,
    });
    if (r.response === 0) setImmediate(() => autoUpdater.quitAndInstall());
  });
  const comprobar = () => autoUpdater.checkForUpdates().catch(() => {});
  setTimeout(comprobar, 5000);
  setInterval(comprobar, 4 * 60 * 60 * 1000);
}

ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('update:estado', () => estadoActualizacion);
ipcMain.handle('update:buscar', async () => {
  if (!app.isPackaged) return { estado: 'error', mensaje: 'Solo funciona en la app instalada.' };
  try {
    await autoUpdater.checkForUpdates();
  } catch (e) {
    avisarEstado({ estado: 'error', mensaje: String(e.message || e).slice(0, 200) });
  }
  return estadoActualizacion;
});
ipcMain.handle('update:instalar', () => {
  if (estadoActualizacion.estado === 'lista') autoUpdater.quitAndInstall();
  else shell.openExternal(URL_DESCARGAS);
});

app.setName('LaProductora');
app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId('com.laproductora.presupuestos');
  migrarDatosAntiguos();
  createWindow();
  vigilar();
  configurarActualizaciones();
});
app.on('window-all-closed', () => app.quit());
