'use strict';

/* =========================================================
   Presupuestos Audiovisual — lógica de la aplicación
   ========================================================= */

// ---------- Utilidades ----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const num = (v) => {
  if (v === null || v === undefined || v === '') return 0;
  const n = parseFloat(String(v).replace(',', '.'));
  return isFinite(n) ? n : 0;
};
const optNum = (v) => (v === '' || v === null || v === undefined ? null : num(v));
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' }).format(n || 0);
const fmtNum = (n) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n || 0);
const pct = (n) => (n > 0 ? '+' : '') + new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(n) + '%';
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = (d) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('es-ES') : '');
const unidadTxt = (u, n) => (u === 'horas' ? (n === 1 ? 'hora' : 'horas') : n === 1 ? 'día' : 'días');

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

// ---------- Fotos ----------
const CAT_ICON = {
  'Cámaras': '🎥', 'Ópticas': '🔭', 'Iluminación': '💡', 'Sonido': '🎙️', 'Cables': '🔌',
  'Soportes y grip': '🗜️', 'Monitores': '🖥️', 'Streaming': '📡', 'Energía': '🔋',
};
const catIcon = (c) => CAT_ICON[c] || '📦';
// Dibujos de línea para las categorías (versión móvil)
const SVG_CAT = {
  camara: '<path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h9A1.5 1.5 0 0 1 15 8.5v7a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 3 15.5z"/><path d="m15 10.5 5-3v9l-5-3"/><circle cx="7" cy="4.5" r="1.5"/><circle cx="11.5" cy="4.5" r="1.5"/>',
  optica: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3.5v4M20.5 12h-4M12 20.5v-4M3.5 12h4"/>',
  luz: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
  sonido: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  cable: '<path d="M7 3v4M11 3v4"/><path d="M5 7h8v3a4 4 0 0 1-8 0z"/><path d="M9 14v2a5 5 0 0 0 5 5h1a4 4 0 0 0 4-4V9"/><circle cx="19" cy="7" r="2"/>',
  soporte: '<path d="M8 3h8M12 3v6"/><path d="M12 9 5 21M12 9l7 12M12 9v12"/>',
  monitor: '<rect x="2.5" y="4" width="19" height="12.5" rx="1.5"/><path d="M8.5 20.5h7M12 16.5v4"/>',
  stream: '<circle cx="12" cy="12" r="2"/><path d="M8.2 15.8a5.4 5.4 0 0 1 0-7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.3 18.7a9.5 9.5 0 0 1 0-13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/>',
  energia: '<rect x="2.5" y="7" width="17" height="10" rx="2"/><path d="M21.5 10.5v3"/><path d="m11.5 9-2.5 3.5h4L10.5 15"/>',
  caja: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
};
function claveCat(c) {
  const t = String(c || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/camar|camer|video/.test(t)) return 'camara';
  if (/optic|objetiv|lente/.test(t)) return 'optica';
  if (/ilumin|luz|luces|led|foco/.test(t)) return 'luz';
  if (/sonid|audio|micro/.test(t)) return 'sonido';
  if (/cable|conex/.test(t)) return 'cable';
  if (/soport|grip|tripod|tripie|estabiliz|gimbal/.test(t)) return 'soporte';
  if (/monitor|pantall/.test(t)) return 'monitor';
  if (/stream|directo|emision|realiz/.test(t)) return 'stream';
  if (/energ|bater|corriente/.test(t)) return 'energia';
  return 'caja';
}
const svgCat = (c) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG_CAT[claveCat(c)]}</svg>`;

function thumb(m, cat, cls = '') {
  if (m && m.foto) return `<img class="thumb ${cls}" src="${m.foto}" data-zoom="${m.id}" alt="" />`;
  return `<span class="thumb ph ${cls}">${catIcon(m ? m.categoria : cat)}</span>`;
}

// Reduce la imagen (máx. 480 px) y la convierte a JPEG para no inflar el archivo de datos
function procesarImagen(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const MAX = 480;
      const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * k));
      const h = Math.max(1, Math.round(img.naturalHeight * k));
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve(cv.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('No se ha podido leer la imagen'));
    img.src = src;
  });
}
const blobToDataUrl = (blob) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
async function imagenDesdeUrl(url) {
  url = url.trim();
  if (url.startsWith('data:image/')) return procesarImagen(url);
  if (!/^https?:\/\//i.test(url)) throw new Error('Pega una dirección que empiece por http:// o https://');
  if (!hasApi) return procesarImagen(url);
  return procesarImagen(await window.api.fetchImage(url));
}
function consultaMaterial(nombre, marca) {
  nombre = String(nombre || '').trim();
  marca = String(marca || '').trim();
  if (!nombre) return '';
  return (marca && !nombre.toLowerCase().includes(marca.toLowerCase()) ? marca + ' ' : '') + nombre;
}
async function buscarCandidatas(q) {
  const r = await window.api.searchImages(q);
  return (r && r.resultados) || [];
}
// Descarga la foto en tamaño grande; si la web no la deja descargar, usa la miniatura
async function descargarCandidata(c) {
  try {
    return await procesarImagen(await window.api.fetchImage(c.url));
  } catch (e) {
    if (!c.thumb || c.thumb === c.url) throw e;
    return procesarImagen(await window.api.fetchImage(c.thumb));
  }
}
async function buscarFotoAuto(m) {
  const q = consultaMaterial(m.nombre, m.marca);
  if (!q) return null;
  const cands = await buscarCandidatas(q);
  for (const c of cands.slice(0, 5)) {
    try {
      return await descargarCandidata(c);
    } catch (_) {
      /* probar la siguiente */
    }
  }
  return null;
}

function abrirBusquedaImagenes(texto) {
  const url = 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(texto);
  if (hasApi) window.api.openExternal(url);
  else window.open(url, '_blank');
}

// Ampliar foto al hacer clic
document.addEventListener('click', (e) => {
  const z = e.target.closest('[data-zoom]');
  if (!z) return;
  e.stopPropagation();
  const m = matById(z.dataset.zoom);
  if (!m || !m.foto) return;
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.innerHTML = `<img src="${m.foto}" alt="" /><div>${esc(m.nombre)}</div>`;
  lb.addEventListener('click', () => lb.remove());
  document.body.appendChild(lb);
}, true);

// Evitar que soltar un archivo fuera de la zona de foto abra el archivo en la ventana
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());

// Pegar (Ctrl+V) una imagen: lo gestiona el formulario abierto
let pasteHandler = null;
document.addEventListener('paste', (e) => pasteHandler && pasteHandler(e));

// ---------- Datos ----------
const DEFAULT_DATA = () => ({
  version: 1,
  ajustes: {
    empresa: 'LaProductora',
    cif: '',
    direccion: '',
    telefono: '',
    email: '',
    web: '',
    iva: 21,
    validez: 30,
    prefijo: 'P',
    precioKm: 0.4,
    consumo: 6, // litros a los 100 km
    precioGasoleo: 1.45, // €/L, se actualiza solo con la media de España
    precioGasolina: 1.55,
    preciosCombustibleFecha: '',
    preciosCombustibleAuto: 0,
    fotosPdf: 'si',
    avisoHora: 9,
    avisoHoraHoy: 8,
    avisoHoraV2: 1,
    retransmision: [
      { nombre: 'Canal TE', precio: 0 },
      { nombre: 'Canal TE24', precio: 0 },
      { nombre: 'Redes sociales', precio: 0 },
    ],
    condiciones:
      'Presupuesto válido durante el periodo indicado. El material se entrega revisado y debe devolverse en las mismas condiciones. Cualquier daño o pérdida será facturado al cliente. Forma de pago: 50% a la aceptación y 50% a la finalización del evento.',
  },
  categorias: ['Cámaras', 'Ópticas', 'Iluminación', 'Sonido', 'Cables', 'Soportes y grip', 'Monitores', 'Streaming', 'Energía', 'Otros'],
  roles: [
    { id: uid(), nombre: 'Operador/a de cámara', tarifaDia: 250, tarifaHora: 35 },
    { id: uid(), nombre: 'Técnico/a de sonido', tarifaDia: 220, tarifaHora: 30 },
    { id: uid(), nombre: 'Técnico/a de iluminación', tarifaDia: 220, tarifaHora: 30 },
    { id: uid(), nombre: 'Realizador/a', tarifaDia: 300, tarifaHora: 40 },
    { id: uid(), nombre: 'Auxiliar / Montaje', tarifaDia: 150, tarifaHora: 20 },
  ],
  materiales: [
    { id: uid(), nombre: 'Sony FX6', categoria: 'Cámaras', marca: 'Sony', stock: 2, precioDia: 150, precioHora: 25, compDia: 170, compHora: 30, notas: '' },
    { id: uid(), nombre: 'Blackmagic URSA Mini Pro 12K', categoria: 'Cámaras', marca: 'Blackmagic', stock: 1, precioDia: 180, precioHora: 30, compDia: 160, compHora: 28, notas: '' },
    { id: uid(), nombre: 'Aputure LS 600d Pro', categoria: 'Iluminación', marca: 'Aputure', stock: 4, precioDia: 60, precioHora: 12, compDia: 65, compHora: null, notas: '' },
    { id: uid(), nombre: 'Panel LED Nanlite PavoTube II 30C', categoria: 'Iluminación', marca: 'Nanlite', stock: 6, precioDia: 25, precioHora: 5, compDia: 22, compHora: null, notas: '' },
    { id: uid(), nombre: 'Cable SDI 3G 25 m', categoria: 'Cables', marca: '', stock: 10, precioDia: 6, precioHora: 1, compDia: 8, compHora: null, notas: '' },
    { id: uid(), nombre: 'Cable XLR 10 m', categoria: 'Cables', marca: '', stock: 20, precioDia: 3, precioHora: 0.5, compDia: 3, compHora: null, notas: '' },
    { id: uid(), nombre: 'Micrófono inalámbrico Sennheiser EW-D', categoria: 'Sonido', marca: 'Sennheiser', stock: 4, precioDia: 35, precioHora: 6, compDia: 40, compHora: null, notas: '' },
    { id: uid(), nombre: 'Trípode Sachtler Flowtech 75', categoria: 'Soportes y grip', marca: 'Sachtler', stock: 3, precioDia: 30, precioHora: 5, compDia: 28, compHora: null, notas: '' },
  ],
  presupuestos: [],
});

let DB = DEFAULT_DATA();
const hasApi = typeof window.api !== 'undefined';

async function loadData() {
  let d = null;
  try {
    d = hasApi ? await window.api.load() : JSON.parse(localStorage.getItem('presupuestos-av') || 'null');
  } catch (e) {
    console.error(e);
  }
  if (d) {
    setDB(d);
  } else {
    await saveNow();
  }
}

let ajustesMigrados = false;
function setDB(d) {
  const def = DEFAULT_DATA();
  DB = { ...def, ...d, ajustes: { ...def.ajustes, ...(d.ajustes || {}) } };
  // Los avisos pasan a salir a las 9:00 del día antes (antes, por defecto, a las 18:00)
  if (d.ajustes && !d.ajustes.avisoHoraV2) {
    if (d.ajustes.avisoHora === undefined || String(d.ajustes.avisoHora) === '18') DB.ajustes.avisoHora = 9;
    DB.ajustes.avisoHoraV2 = 1;
    ajustesMigrados = true;
  }
}

// ---------- Sincronización con otros ordenadores (carpeta compartida) ----------
let externoPendiente = false;
const modalAbierto = () => !$('#modalBg').classList.contains('hidden');
async function aplicarExterno() {
  externoPendiente = false;
  if (modoNube) {
    render();
    return;
  }
  try {
    const d = await window.api.load();
    if (!d) return;
    setDB(d);
    render();
    toast('🔄 Datos actualizados desde otro ordenador');
  } catch (e) {
    console.error(e);
  }
}
if (hasApi && window.api.onDatosExternos) {
  window.api.onDatosExternos(() => {
    if (modoNube) return; // con cuentas, la sincronización la hace la nube
    // si estás editando, se aplica al terminar (y al guardar se unen los cambios de los dos)
    if (modalAbierto() || saveTimer) externoPendiente = true;
    else aplicarExterno();
  });
}

let saveTimer = null;
function save() {
  $('#saveStatus').textContent = 'Guardando…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 300);
}
async function saveNow() {
  saveTimer = null;
  try {
    if (modoNube) {
      Cloud.guardar(DB);
      $('#saveStatus').textContent = '☁️ Guardado en la nube';
      if (externoPendiente && !modalAbierto()) aplicarExterno();
      return;
    }
    if (hasApi) {
      const unidos = await window.api.save(DB);
      if (unidos) {
        // otro ordenador había añadido cosas: ya están unidas
        setDB(unidos);
        externoPendiente = false;
        if (!modalAbierto()) render();
        toast('🔄 Se han unido cambios de otro ordenador');
      } else if (externoPendiente && !modalAbierto()) aplicarExterno();
    } else localStorage.setItem('presupuestos-av', JSON.stringify(DB));
    $('#saveStatus').textContent = '✓ Guardado';
  } catch (e) {
    console.error(e);
    $('#saveStatus').textContent = '⚠ Error al guardar';
  }
}

const matById = (id) => DB.materiales.find((m) => m.id === id);

// ---------- Navegación ----------
let currentView = 'inventario';
function showView(v) {
  currentView = v;
  $$('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
  $$('.view').forEach((s) => s.classList.toggle('active', s.id === 'view-' + v));
  render();
}
$$('.nav-btn').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));

function render() {
  if (currentView === 'inventario') renderInventario();
  if (currentView === 'competencia') renderCompetencia();
  if (currentView === 'presupuestos') {
    if (editingId) renderEditor();
    else renderListaPresupuestos();
  }
  if (currentView === 'calendario') renderCalendario();
  if (currentView === 'ajustes') renderAjustes();
}

function fillCategoriaSelect(sel, withAll = true) {
  const cur = sel.value;
  sel.innerHTML =
    (withAll ? '<option value="">Todas las categorías</option>' : '') +
    DB.categorias.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  if ([...sel.options].some((o) => o.value === cur)) sel.value = cur;
}

// ---------- Comparativa ----------
function diffInfo(mine, comp) {
  if (!comp || !mine) return { html: '<span class="tag">—</span>', diff: null };
  const d = ((mine - comp) / comp) * 100;
  if (Math.abs(d) < 0.5) return { html: '<span class="tag">igual</span>', diff: 0 };
  return { html: `<span class="tag ${d < 0 ? 'good' : 'bad'}">${pct(d)}</span>`, diff: d };
}

// =========================================================
// INVENTARIO
// =========================================================
function filtrarMateriales(q, cat) {
  q = (q || '').toLowerCase().trim();
  return DB.materiales
    .filter((m) => !cat || m.categoria === cat)
    .filter((m) => !q || [m.nombre, m.marca, m.notas, m.categoria].join(' ').toLowerCase().includes(q))
    .sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre));
}

function renderInventario() {
  fillCategoriaSelect($('#invCategoria'));
  const list = filtrarMateriales($('#invBuscar').value, $('#invCategoria').value);
  const totalUnidades = DB.materiales.reduce((s, m) => s + num(m.stock), 0);
  $('#invResumen').textContent = `${DB.materiales.length} referencias · ${fmtNum(totalUnidades)} unidades`;
  const sinFoto = DB.materiales.filter((m) => !m.foto).length;
  const banner = $('#invSinFoto');
  banner.classList.toggle('hidden', !sinFoto || !hasApi);
  banner.innerHTML = `<span>📷 Hay <strong>${sinFoto}</strong> material${sinFoto === 1 ? '' : 'es'} sin foto.</span>
    <button class="btn primary small" id="btnFotosAuto">🌐 Buscar las fotos en internet</button>`;

  let html = `<thead><tr>
    <th>Material</th><th>Marca</th><th class="num">Stock</th>
    <th class="num">Mi precio / día</th><th class="num">Mi precio / hora</th>
    <th class="num">Competencia / día</th><th class="num">Dif.</th><th>Notas</th><th></th></tr></thead><tbody>`;
  if (!list.length) {
    html += `<tr><td colspan="9" class="empty">No hay material. Pulsa “+ Añadir material” para empezar.</td></tr>`;
  }
  let lastCat = null;
  for (const m of list) {
    if (m.categoria !== lastCat) {
      lastCat = m.categoria;
      html += `<tr class="cat-row"><td colspan="9">${esc(m.categoria)}</td></tr>`;
    }
    html += `<tr>
      <td><div class="mat-cell">${thumb(m)}<strong>${esc(m.nombre)}</strong></div></td>
      <td>${esc(m.marca)}</td>
      <td class="num">${fmtNum(m.stock)}</td>
      <td class="num">${eur(m.precioDia)}</td>
      <td class="num">${m.precioHora != null ? eur(m.precioHora) : '<span class="muted">—</span>'}</td>
      <td class="num">${m.compDia != null ? eur(m.compDia) : '<span class="muted">—</span>'}</td>
      <td class="num">${diffInfo(m.precioDia, m.compDia).html}</td>
      <td class="muted">${esc(m.notas)}</td>
      <td class="actions">
        <button class="icon-btn" title="Editar" data-act="edit-mat" data-id="${m.id}">✏️</button>
        <button class="icon-btn" title="Duplicar" data-act="dup-mat" data-id="${m.id}">📄</button>
        <button class="icon-btn" title="Eliminar" data-act="del-mat" data-id="${m.id}">🗑️</button>
      </td></tr>`;
  }
  $('#tablaInventario').innerHTML = html + '</tbody>';
  renderCatalogo();
}

// ---- Catálogo (móvil): categorías con dibujo → productos de 2 en 2 con foto grande ----
let invCat = null;
function tarjetaProducto(m) {
  const foto = m.foto ? `<img src="${m.foto}" alt="" loading="lazy" />` : `<span class="prod-sin">${svgCat(m.categoria)}</span>`;
  return `<button class="prod" data-act="edit-mat" data-id="${m.id}">
    <span class="prod-foto">${foto}</span>
    <span class="prod-nom">${esc(m.nombre)}</span>
    ${m.precioDia ? `<span class="prod-precio">${eur(m.precioDia)}<small> / día</small></span>` : ''}
  </button>`;
}
function renderCatalogo() {
  const box = $('#invCatalogo');
  if (!box) return;
  const q = $('#invBuscar').value.trim();
  if (q) {
    const lista = filtrarMateriales(q, '');
    box.innerHTML = `<div class="cat-sub">${lista.length} resultado${lista.length === 1 ? '' : 's'}</div>
      <div class="prod-grid">${lista.map(tarjetaProducto).join('') || '<p class="muted">No hay material que coincida.</p>'}</div>`;
    return;
  }
  const cats = DB.categorias.filter((c) => DB.materiales.some((m) => m.categoria === c));
  DB.materiales.forEach((m) => !cats.includes(m.categoria) && cats.push(m.categoria));
  if (invCat && !cats.includes(invCat)) invCat = null;
  if (!invCat) {
    box.innerHTML = `<div class="cat-grid">${cats
      .map((c) => {
        const n = DB.materiales.filter((m) => m.categoria === c).length;
        return `<button class="cat-card" data-cat="${esc(c)}"><span class="cat-ico">${svgCat(c)}</span>
          <span class="cat-nom">${esc(c)}</span><span class="cat-n">${n} producto${n === 1 ? '' : 's'}</span></button>`;
      })
      .join('')}</div>` + (cats.length ? '' : '<p class="muted">Todavía no hay material.</p>');
    return;
  }
  const lista = DB.materiales.filter((m) => m.categoria === invCat).sort((a, b) => a.nombre.localeCompare(b.nombre));
  box.innerHTML = `<div class="cat-top">
      <button class="cat-volver" data-cat="">‹ Categorías</button>
    </div>
    <div class="cat-titulo"><span class="cat-ico sm">${svgCat(invCat)}</span><div><h2>${esc(invCat)}</h2>
      <div class="cat-sub">${lista.length} producto${lista.length === 1 ? '' : 's'}</div></div></div>
    <div class="prod-grid">${lista.map(tarjetaProducto).join('')}</div>`;
}
$('#invCatalogo').addEventListener('click', (e) => {
  const c = e.target.closest('[data-cat]');
  if (c) {
    invCat = c.dataset.cat || null;
    renderCatalogo();
    document.querySelector('main').scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const p = e.target.closest('[data-act=edit-mat]');
  if (p) openMaterialModal(matById(p.dataset.id));
});

$('#invBuscar').addEventListener('input', renderInventario);
$('#invCategoria').addEventListener('change', renderInventario);
$('#btnNuevoMaterial').addEventListener('click', () => openMaterialModal());
$('#invSinFoto').addEventListener('click', (e) => {
  if (e.target.closest('#btnFotosAuto')) fotosAutomaticas(DB.materiales.filter((m) => !m.foto));
});

// Busca en internet la foto de varios materiales de golpe
async function fotosAutomaticas(lista) {
  if (!lista.length) return;
  let cancelado = false;
  const encontrados = [];
  const noEncontrados = [];
  openModal(
    `<h2>🌐 Buscando fotos en internet</h2>
    <p id="faEstado">Preparando…</p>
    <div class="progress"><div id="faBarra"></div></div>
    <div id="faLista" class="fa-lista"></div>
    <div class="modal-foot"><button class="btn" id="faBtn">Cancelar</button></div>`,
    (root) => {
      $('#faBtn', root).addEventListener('click', () => {
        cancelado = true;
        closeModal();
        renderInventario();
      });
    }
  );
  for (let i = 0; i < lista.length && !cancelado; i++) {
    const m = lista[i];
    $('#faEstado').innerHTML = `(${i + 1}/${lista.length}) Buscando <strong>${esc(m.nombre)}</strong>…`;
    $('#faBarra').style.width = (i / lista.length) * 100 + '%';
    let foto = null;
    try {
      foto = await buscarFotoAuto(m);
    } catch (_) {
      foto = null;
    }
    if (cancelado) break;
    if (foto && !m.foto) {
      m.foto = foto;
      encontrados.push(m);
      save();
    } else if (!m.foto) noEncontrados.push(m);
    $('#faLista').insertAdjacentHTML(
      'beforeend',
      `<div class="fa-item">${thumb(m, null, 'sm')}<span>${esc(m.nombre)}</span>${m.foto ? '<span class="tag good">✓ foto encontrada</span>' : '<span class="tag bad">sin foto</span>'}</div>`
    );
    $('#faLista').scrollTop = 1e6;
  }
  if (cancelado) return;
  $('#faBarra').style.width = '100%';
  $('#faEstado').innerHTML = `✅ Fotos encontradas: <strong>${encontrados.length}</strong> · Sin encontrar: <strong>${noEncontrados.length}</strong>.
    ${noEncontrados.length ? '<br/>Para los que no tienen foto, pulsa <em>Poner foto</em> y añádela tú.' : ''}
    <br/><span class="muted">Revisa que cada foto sea la correcta: si alguna no lo es, edita el material y elige otra.</span>`;
  $('#faLista').innerHTML =
    noEncontrados
      .map((m) => `<div class="fa-item">${thumb(m, null, 'sm')}<span>${esc(m.nombre)}</span><button class="btn small" data-poner="${m.id}">📷 Poner foto</button></div>`)
      .join('') || '<div class="muted">¡Todos los materiales tienen foto!</div>';
  $('#faBtn').textContent = 'Cerrar';
  $('#faLista').addEventListener('click', (e) => {
    const b = e.target.closest('[data-poner]');
    if (b) openMaterialModal(matById(b.dataset.poner));
  });
  renderInventario();
}
$('#tablaInventario').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const m = matById(b.dataset.id);
  if (b.dataset.act === 'edit-mat') openMaterialModal(m);
  if (b.dataset.act === 'dup-mat') {
    DB.materiales.push({ ...m, id: uid(), nombre: m.nombre + ' (copia)' });
    save();
    renderInventario();
  }
  if (b.dataset.act === 'del-mat' && confirm(`¿Eliminar "${m.nombre}" del inventario?`)) {
    DB.materiales = DB.materiales.filter((x) => x.id !== m.id);
    save();
    renderInventario();
  }
});

function openModal(html, onReady) {
  $('#modal').innerHTML = html;
  $('#modalBg').classList.remove('hidden');
  onReady && onReady($('#modal'));
  const first = $('#modal input, #modal select');
  first && first.focus();
}
function closeModal() {
  pasteHandler = null;
  if (externoPendiente && !saveTimer) setTimeout(aplicarExterno, 400);
  $('#modalBg').classList.add('hidden');
  $('#modal').innerHTML = '';
}
$('#modalBg').addEventListener('mousedown', (e) => {
  if (e.target.id === 'modalBg') closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#modalBg').classList.contains('hidden')) closeModal();
});

function openMaterialModal(m) {
  const isNew = !m;
  m = m || { nombre: '', categoria: DB.categorias[0] || 'Otros', marca: '', stock: 1, precioDia: '', precioHora: '', compDia: '', compHora: '', notas: '' };
  const v = (x) => (x === null || x === undefined ? '' : esc(x));
  openModal(
    `<h2>${isNew ? 'Añadir material' : 'Editar material'}</h2>
    <form id="matForm">
      <div class="form-grid">
        <label>Nombre *<input name="nombre" required value="${v(m.nombre)}" placeholder="Ej: Sony FX6" /></label>
        <label>Categoría<select name="categoria">${DB.categorias
          .map((c) => `<option ${c === m.categoria ? 'selected' : ''}>${esc(c)}</option>`)
          .join('')}</select></label>
        <label>Marca / modelo<input name="marca" value="${v(m.marca)}" /></label>
        <label>Unidades en stock<input name="stock" type="number" min="0" step="1" value="${v(m.stock)}" /></label>
      </div>
      <div class="section-title">📷 Foto del material</div>
      <div class="foto-box">
        <div class="foto-drop" id="fotoDrop"></div>
        <div class="foto-actions">
          <div class="row">
            <button type="button" class="btn small primary" id="fotoInternet">🌐 Buscar foto en internet</button>
            <button type="button" class="btn small" id="fotoArchivo">📁 Elegir archivo…</button>
            <button type="button" class="btn small danger" id="fotoQuitar">Quitar foto</button>
          </div>
          <div class="row">
            <input id="fotoUrl" placeholder="…o pega aquí la dirección (URL) de la imagen" />
            <button type="button" class="btn small" id="fotoUrlBtn">Usar</button>
          </div>
          <div class="foto-help">
            La app <strong>busca sola la foto real del producto</strong> en internet a partir del nombre y la marca y elige la primera.
            Si no es la correcta, haz clic en otra de las sugerencias. Si no aparece, pon tú la foto: <em>Elegir archivo</em>,
            arrástrala al recuadro, pégala con <strong>Ctrl+V</strong> (⌘+V en Mac) o
            <a href="#" id="fotoGoogle">búscala en Google con tu navegador</a>.
          </div>
        </div>
        <input type="file" id="fotoFile" accept="image/*" hidden />
      </div>
      <div class="foto-results hidden" id="fotoResultados"></div>
      <div class="section-title">💰 Mi precio de alquiler</div>
      <div class="form-grid">
        <label>Precio por día (€) *<input name="precioDia" type="number" min="0" step="0.01" required value="${v(m.precioDia)}" /></label>
        <label>Precio por hora (€)<input name="precioHora" type="number" min="0" step="0.01" value="${v(m.precioHora)}" placeholder="opcional" /></label>
      </div>
      <div class="section-title">📊 Precio estimado de la competencia</div>
      <div class="form-grid">
        <label>Competencia por día (€)<input name="compDia" type="number" min="0" step="0.01" value="${v(m.compDia)}" placeholder="opcional" /></label>
        <label>Competencia por hora (€)<input name="compHora" type="number" min="0" step="0.01" value="${v(m.compHora)}" placeholder="opcional" /></label>
      </div>
      <label class="full">Notas<textarea name="notas" rows="2">${v(m.notas)}</textarea></label>
      <div class="modal-foot">
        <button type="button" class="btn" data-close>Cancelar</button>
        ${isNew ? '<button type="submit" class="btn" data-another>Guardar y añadir otro</button>' : ''}
        <button type="submit" class="btn primary">Guardar</button>
      </div>
    </form>`,
    (root) => {
      $('[data-close]', root).addEventListener('click', closeModal);
      initFotoEditor(root, m);
      let another = false;
      const anotherBtn = $('[data-another]', root);
      anotherBtn && anotherBtn.addEventListener('click', () => (another = true));
      $('#matForm', root).addEventListener('submit', (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const data = {
          nombre: f.get('nombre').trim(),
          categoria: f.get('categoria'),
          marca: f.get('marca').trim(),
          stock: num(f.get('stock')),
          precioDia: num(f.get('precioDia')),
          precioHora: optNum(f.get('precioHora')),
          compDia: optNum(f.get('compDia')),
          compHora: optNum(f.get('compHora')),
          notas: f.get('notas').trim(),
          foto: root.fotoActual || null,
        };
        let nuevo = null;
        if (isNew) DB.materiales.push((nuevo = { id: uid(), ...data }));
        else Object.assign(m, data);
        // Si se guarda sin foto y aún no se había buscado, buscarla en segundo plano
        const destino = nuevo || m;
        if (!destino.foto && hasApi && !root.fotoQuitada && !root.sinResultados)
          buscarFotoAuto(destino)
            .then((f) => {
              if (f && !destino.foto) {
                destino.foto = f;
                save();
                render();
                toast('Foto encontrada para ' + destino.nombre);
              } else if (!f) toast('No se encontró foto de ' + destino.nombre + '. Puedes ponerla tú.');
            })
            .catch(() => {});
        save();
        render();
        if (another) {
          closeModal();
          toast('Material guardado');
          openMaterialModal();
          $('#matForm select[name=categoria]').value = data.categoria;
        } else closeModal();
      });
    }
  );
}

function initFotoEditor(root, m) {
  root.fotoActual = m.foto || null;
  const drop = $('#fotoDrop', root);
  const pintar = () => {
    drop.innerHTML = root.fotoActual
      ? `<img src="${root.fotoActual}" alt="" />`
      : `<div><span class="ph-ico">${catIcon($('select[name=categoria]', root).value)}</span>Sin foto<br/>Arrastra o pega una imagen aquí</div>`;
    $('#fotoQuitar', root).classList.toggle('hidden', !root.fotoActual);
  };
  const usar = async (promesa) => {
    drop.classList.add('loading');
    try {
      root.fotoActual = await promesa;
      root.fotoAuto = false;
      $$('.foto-cand.sel', root).forEach((x) => x.classList.remove('sel'));
      pintar();
      toast('Foto añadida');
    } catch (err) {
      alert('No se ha podido usar esa imagen.\n' + (err && err.message ? err.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') : ''));
    } finally {
      drop.classList.remove('loading');
    }
  };
  pintar();
  $('select[name=categoria]', root).addEventListener('change', pintar);

  // ---- Búsqueda automática en internet ----
  const consulta = () => consultaMaterial($('input[name=nombre]', root).value, $('input[name=marca]', root).value);
  const box = $('#fotoResultados', root);
  let ultima = '';
  let cands = [];

  const elegir = async (i, auto) => {
    const btn = $(`.foto-cand[data-i="${i}"]`, box);
    if (!btn || !cands[i]) return;
    drop.classList.add('loading');
    try {
      const foto = await descargarCandidata(cands[i]);
      if (auto && root.fotoActual && !root.fotoAuto) return; // el usuario ya eligió otra cosa
      root.fotoActual = foto;
      root.fotoAuto = !!auto;
      $$('.foto-cand.sel', box).forEach((x) => x.classList.remove('sel'));
      btn.classList.add('sel');
      pintar();
    } catch (err) {
      btn.classList.add('roto');
      btn.title = 'Esta foto no se puede descargar';
      if (auto) {
        // probar con la siguiente sugerencia
        const sig = $$('.foto-cand:not(.roto)', box)[0];
        if (sig) return elegir(+sig.dataset.i, true);
      } else alert('Esa foto no se puede descargar. Prueba con otra o ponla tú.');
    } finally {
      drop.classList.remove('loading');
    }
  };

  const buscar = async (auto) => {
    const q = consulta();
    if (!q) {
      if (!auto) alert('Escribe primero el nombre del material.');
      return;
    }
    if (auto && q === ultima) return;
    ultima = q;
    box.classList.remove('hidden');
    if (!hasApi) {
      box.innerHTML = '<div class="foto-none">La búsqueda automática de fotos solo funciona en el ordenador. Pon tú la foto (cámara o galería).</div>';
      return;
    }
    box.innerHTML = `<div class="muted">🔎 Buscando fotos de <strong>${esc(q)}</strong> en internet…</div>`;
    let res = [];
    let fallo = false;
    try {
      res = await buscarCandidatas(q);
    } catch (e) {
      fallo = true;
    }
    if (q !== ultima || !document.body.contains(box)) return; // búsqueda antigua o ventana cerrada
    cands = res.slice(0, 12);
    root.sinResultados = !cands.length && !fallo;
    if (!cands.length) {
      box.innerHTML = `<div class="foto-none">😕 ${fallo ? 'No se ha podido conectar con internet para buscar' : 'No he encontrado fotos de <strong>' + esc(q) + '</strong> en internet'}.
        <br/>Pon tú la foto: pulsa <em>Elegir archivo</em>, arrástrala al recuadro o pégala con <strong>Ctrl+V</strong>.</div>`;
      return;
    }
    box.innerHTML = `<div class="foto-results-head"><span>Fotos encontradas para <strong>${esc(q)}</strong> — haz clic en la correcta</span>
        <span class="muted">¿Ninguna es correcta? Pon tú la foto.</span></div>
      <div class="foto-grid">${cands
        .map((c, i) => `<button type="button" class="foto-cand cargando" data-i="${i}" title="${esc(c.title || c.source)}"></button>`)
        .join('')}</div>`;
    // Descargar las miniaturas a través de la app (más fiable que cargarlas directamente)
    cands.forEach((c, i) => {
      window.api
        .fetchImage(c.thumb || c.url)
        .then((src) => {
          const b = $(`.foto-cand[data-i="${i}"]`, box);
          if (b) {
            b.classList.remove('cargando');
            b.innerHTML = `<img src="${src}" alt="" />`;
          }
        })
        .catch(() => {
          const b = $(`.foto-cand[data-i="${i}"]`, box);
          if (b && !b.classList.contains('sel')) b.classList.add('roto');
        });
    });
    if (!root.fotoActual || root.fotoAuto) elegir(0, true);
  };
  box.addEventListener('click', (e) => {
    const c = e.target.closest('.foto-cand');
    if (c) elegir(+c.dataset.i, false);
  });
  $('#fotoInternet', root).addEventListener('click', () => {
    ultima = '';
    buscar(false);
  });
  ['nombre', 'marca'].forEach((n) =>
    $(`input[name=${n}]`, root).addEventListener('change', () => {
      if (!root.fotoActual || root.fotoAuto) buscar(true);
    })
  );
  $('#fotoGoogle', root).addEventListener('click', (e) => {
    e.preventDefault();
    const q = consulta();
    if (!q) return alert('Escribe primero el nombre del material.');
    abrirBusquedaImagenes(q);
  });
  if (!root.fotoActual && consulta()) buscar(true);
  $('#fotoArchivo', root).addEventListener('click', () => $('#fotoFile', root).click());
  $('#fotoFile', root).addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (f) usar(blobToDataUrl(f).then(procesarImagen));
  });
  $('#fotoQuitar', root).addEventListener('click', () => {
    root.fotoActual = null;
    root.fotoAuto = false;
    root.fotoQuitada = true;
    $$('.foto-cand.sel', root).forEach((x) => x.classList.remove('sel'));
    pintar();
  });
  const usarUrl = () => {
    const u = $('#fotoUrl', root).value;
    if (!u.trim()) return;
    usar(imagenDesdeUrl(u)).then(() => ($('#fotoUrl', root).value = ''));
  };
  $('#fotoUrlBtn', root).addEventListener('click', usarUrl);
  $('#fotoUrl', root).addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      usarUrl();
    }
  });

  // Arrastrar y soltar (archivo del ordenador o imagen desde el navegador)
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    drop.classList.remove('over');
    const dt = e.dataTransfer;
    const file = [...dt.files].find((f) => f.type.startsWith('image/'));
    if (file) return usar(blobToDataUrl(file).then(procesarImagen));
    const html = dt.getData('text/html');
    const m2 = html && html.match(/<img[^>]+src=["']([^"']+)["']/i);
    const url = (m2 && m2[1].replace(/&amp;/g, '&')) || (dt.getData('text/uri-list') || dt.getData('text/plain') || '').split('\n')[0];
    if (url) usar(imagenDesdeUrl(url));
  });

  // Pegar con Ctrl+V
  pasteHandler = (e) => {
    const items = [...(e.clipboardData ? e.clipboardData.items : [])];
    const imgItem = items.find((i) => i.kind === 'file' && i.type.startsWith('image/'));
    if (imgItem) {
      e.preventDefault();
      return usar(blobToDataUrl(imgItem.getAsFile()).then(procesarImagen));
    }
    const text = (e.clipboardData && e.clipboardData.getData('text/plain')) || '';
    const enCampoTexto = e.target.matches && e.target.matches('input, textarea') && e.target.id !== 'fotoUrl';
    if (!enCampoTexto && /^(https?:\/\/|data:image\/)\S+$/i.test(text.trim())) {
      e.preventDefault();
      usar(imagenDesdeUrl(text));
    }
  };
}

// =========================================================
// COMPETENCIA
// =========================================================
function renderCompetencia() {
  fillCategoriaSelect($('#compCategoria'));
  const list = filtrarMateriales($('#compBuscar').value, $('#compCategoria').value);

  const conComp = DB.materiales.filter((m) => m.compDia && m.precioDia);
  const diffs = conComp.map((m) => ((m.precioDia - m.compDia) / m.compDia) * 100);
  const media = diffs.length ? diffs.reduce((a, b) => a + b, 0) / diffs.length : 0;
  const masBaratos = diffs.filter((d) => d < -0.5).length;
  const masCaros = diffs.filter((d) => d > 0.5).length;
  const sinDato = DB.materiales.length - conComp.length;

  $('#compCards').innerHTML = `
    <div class="card"><div class="label">Diferencia media (por día)</div><div class="value ${media < 0 ? 'good' : media > 0 ? 'bad' : ''}">${diffs.length ? pct(media) : '—'}</div></div>
    <div class="card"><div class="label">Más barato que la competencia</div><div class="value good">${masBaratos}</div></div>
    <div class="card"><div class="label">Más caro que la competencia</div><div class="value bad">${masCaros}</div></div>
    <div class="card"><div class="label">Sin precio de competencia</div><div class="value">${sinDato}</div></div>`;

  let html = `<thead><tr><th>Material</th><th>Categoría</th>
    <th class="num">Mi precio/día</th><th class="num">Competencia/día</th><th class="num">Dif. día</th><th class="num">Diferencia €</th>
    <th class="num">Mi precio/hora</th><th class="num">Competencia/hora</th><th class="num">Dif. hora</th></tr></thead><tbody>`;
  if (!list.length) html += `<tr><td colspan="9" class="empty">No hay material que mostrar.</td></tr>`;
  const cell = (m, field, isMoney = true) => {
    const val = m[field];
    return `<td class="num"><span class="editable" data-edit="${field}" data-id="${m.id}" title="Doble clic para editar">${
      val != null && val !== '' ? (isMoney ? eur(val) : val) : '<span class="muted">añadir</span>'
    }</span></td>`;
  };
  for (const m of list) {
    const dd = diffInfo(m.precioDia, m.compDia);
    const dh = diffInfo(m.precioHora, m.compHora);
    const diffEur = m.compDia ? m.precioDia - m.compDia : null;
    html += `<tr>
      <td><div class="mat-cell">${thumb(m, null, 'sm')}<strong>${esc(m.nombre)}</strong></div></td>
      <td class="muted">${esc(m.categoria)}</td>
      ${cell(m, 'precioDia')}${cell(m, 'compDia')}
      <td class="num">${dd.html}</td>
      <td class="num">${diffEur == null ? '<span class="muted">—</span>' : `<span style="color:var(--${diffEur < 0 ? 'good' : diffEur > 0 ? 'bad' : 'muted'})">${diffEur > 0 ? '+' : ''}${eur(diffEur)}</span>`}</td>
      ${cell(m, 'precioHora')}${cell(m, 'compHora')}
      <td class="num">${dh.html}</td></tr>`;
  }
  $('#tablaCompetencia').innerHTML = html + '</tbody>';
}
$('#compBuscar').addEventListener('input', renderCompetencia);
$('#compCategoria').addEventListener('change', renderCompetencia);
$('#tablaCompetencia').addEventListener('dblclick', (e) => {
  const span = e.target.closest('[data-edit]');
  if (!span) return;
  const m = matById(span.dataset.id);
  const field = span.dataset.edit;
  const input = document.createElement('input');
  input.type = 'number';
  input.step = '0.01';
  input.min = '0';
  input.value = m[field] ?? '';
  span.replaceWith(input);
  input.focus();
  input.select();
  const commit = () => {
    m[field] = field === 'precioDia' ? num(input.value) : optNum(input.value);
    save();
    renderCompetencia();
  };
  input.addEventListener('blur', commit);
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') input.blur();
    if (ev.key === 'Escape') renderCompetencia();
  });
});

// =========================================================
// PRESUPUESTOS
// =========================================================
let editingId = null;

function siguienteNumero() {
  const year = new Date().getFullYear();
  const pref = `${DB.ajustes.prefijo || 'P'}${year}-`;
  const max = DB.presupuestos
    .filter((p) => (p.numero || '').startsWith(pref))
    .reduce((mx, p) => Math.max(mx, parseInt(p.numero.slice(pref.length), 10) || 0), 0);
  return pref + String(max + 1).padStart(3, '0');
}

function nuevoPresupuesto() {
  const p = {
    id: uid(),
    numero: siguienteNumero(),
    fecha: today(),
    estado: 'borrador',
    cliente: '',
    clienteCif: '',
    clienteContacto: '',
    evento: '',
    lugar: '',
    fechaInicio: '',
    fechaFin: '',
    unidad: 'dias',
    duracion: 1,
    materiales: [],
    descuentoMaterial: 0,
    personal: [],
    transporte: [],
    cableadoModo: 'tarifa',
    cableadoPrecio: 0,
    retransmision: retransDefecto(),
    iva: num(DB.ajustes.iva),
    notas: '',
  };
  DB.presupuestos.push(p);
  save();
  return p;
}

function precioLinea(l, unidad) {
  return unidad === 'horas' ? l.precioHora : l.precioDia;
}

function retransDefecto() {
  return (DB.ajustes.retransmision || []).map((r) => ({ nombre: r.nombre, precio: num(r.precio), activo: false, gratis: false, fijo: true }));
}
function asegurarCampos(p) {
  if (!Array.isArray(p.retransmision)) p.retransmision = retransDefecto();
  if (!p.cableadoModo) p.cableadoModo = 'tarifa';
  if (p.cableadoPrecio == null) p.cableadoPrecio = 0;
  let cambio = false;
  (p.transporte || []).forEach((t) => {
    if (!t.tipo && String(t.unidad || '').trim().toLowerCase() === 'km') {
      t.tipo = 'combustible';
      t.combustible = 'gasoleo';
      t.consumo = num(DB.ajustes.consumo) || 6;
      t.precioLitro = precioLitroHoy('gasoleo');
      cambio = true;
    }
  });
  return cambio;
}
// Un material es "cable" si su categoría es Cables
function esCable(l) {
  const m = matById(l.materialId);
  return ((m && m.categoria) || l.categoria) === 'Cables';
}

function calcular(p) {
  const dur = num(p.duracion);
  let matBruto = 0;
  let cabTarifa = 0;
  let compTotal = 0;
  let compFaltan = 0;
  const lineas = p.materiales.map((l, idx) => {
    const d = l.dur != null ? num(l.dur) : dur;
    const precio = num(precioLinea(l, p.unidad));
    const total = precio * num(l.cantidad) * d;
    const cable = esCable(l);
    const m = matById(l.materialId);
    const comp = m ? (p.unidad === 'horas' ? m.compHora : m.compDia) : null;
    if (cable) cabTarifa += total;
    else {
      matBruto += total;
      if (comp) compTotal += comp * num(l.cantidad) * d;
      else compFaltan++;
    }
    return { ...l, idx, d, precio, total, comp, cable };
  });
  const lineasMat = lineas.filter((l) => !l.cable);
  const lineasCab = lineas.filter((l) => l.cable);
  const descuento = (matBruto * num(p.descuentoMaterial)) / 100;
  const matNeto = matBruto - descuento;
  const cabModo = p.cableadoModo || 'tarifa';
  const cabTotal = !lineasCab.length ? 0 : cabModo === 'gratis' ? 0 : cabModo === 'fijo' ? num(p.cableadoPrecio) : cabTarifa;
  const personal = p.personal.map((r) => ({ ...r, total: num(r.personas) * num(r.tarifa) * num(r.dur) }));
  const persTotal = personal.reduce((s, r) => s + r.total, 0);
  const transporte = p.transporte.map((t) => {
    if (t.tipo !== 'combustible') return { ...t, total: num(t.cantidad) * num(t.precio) };
    // Combustible: km × consumo (L/100 km) × precio del litro
    const litros = (num(t.cantidad) * num(t.consumo)) / 100;
    return { ...t, litros, precio: (num(t.consumo) / 100) * num(t.precioLitro), total: litros * num(t.precioLitro) };
  });
  const transTotal = transporte.reduce((s, t) => s + t.total, 0);
  const retrans = (p.retransmision || []).filter((r) => r.activo).map((r) => ({ ...r, total: r.gratis ? 0 : num(r.precio) }));
  const retransTotal = retrans.reduce((s, r) => s + r.total, 0);
  const base = matNeto + cabTotal + persTotal + transTotal + retransTotal;
  const iva = (base * num(p.iva)) / 100;
  // Comparativa: sólo material (sin cables) con precio de competencia conocido
  const matConComp = lineasMat.filter((l) => l.comp).reduce((s, l) => s + l.total, 0) * (1 - num(p.descuentoMaterial) / 100);
  return {
    lineas, lineasMat, lineasCab, matBruto, descuento, matNeto, cabModo, cabTarifa, cabTotal,
    personal, persTotal, transporte, transTotal, retrans, retransTotal,
    base, iva, total: base + iva, compTotal, compFaltan, matConComp,
  };
}

function renderListaPresupuestos() {
  $('#presLista').classList.remove('hidden');
  $('#presEditor').classList.add('hidden');
  const q = $('#presBuscar').value.toLowerCase().trim();
  const list = DB.presupuestos
    .filter((p) => !q || [p.numero, p.cliente, p.evento, p.lugar].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.numero || '').localeCompare(a.numero || ''));
  let html = `<thead><tr><th>Nº</th><th>Fecha</th><th>Cliente</th><th>Evento</th><th>Duración</th><th>Estado</th><th class="num">Base</th><th class="num">Total (IVA incl.)</th><th></th></tr></thead><tbody>`;
  if (!list.length) html += `<tr><td colspan="9" class="empty">Aún no hay presupuestos. Pulsa “+ Nuevo presupuesto”.</td></tr>`;
  for (const p of list) {
    const c = calcular(p);
    html += `<tr data-open="${p.id}" style="cursor:pointer">
      <td><strong>${esc(p.numero)}</strong></td>
      <td>${fmtDate(p.fecha)}</td>
      <td>${esc(p.cliente) || '<span class="muted">Sin cliente</span>'}</td>
      <td>${esc(p.evento)}</td>
      <td>${fmtNum(p.duracion)} ${unidadTxt(p.unidad, num(p.duracion))}</td>
      <td><span class="tag state-${p.estado}">${esc(p.estado)}</span></td>
      <td class="num">${eur(c.base)}</td>
      <td class="num"><strong>${eur(c.total)}</strong></td>
      <td class="actions">
        <button class="icon-btn" title="Descargar PDF" data-act="pdf-pres" data-id="${p.id}">⬇️</button>
        <button class="icon-btn" title="Imprimir" data-act="print-pres" data-id="${p.id}">🖨️</button>
        <button class="icon-btn" title="Duplicar" data-act="dup-pres" data-id="${p.id}">📄</button>
        <button class="icon-btn" title="Eliminar" data-act="del-pres" data-id="${p.id}">🗑️</button>
      </td></tr>`;
  }
  $('#tablaPresupuestos').innerHTML = html + '</tbody>';
}

$('#presBuscar').addEventListener('input', renderListaPresupuestos);
$('#btnNuevoPres').addEventListener('click', () => {
  editingId = nuevoPresupuesto().id;
  renderEditor();
});
$('#tablaPresupuestos').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) {
    e.stopPropagation();
    const p = DB.presupuestos.find((x) => x.id === b.dataset.id);
    if (b.dataset.act === 'pdf-pres') {
      asegurarCampos(p);
      exportarPdf(p);
      return;
    }
    if (b.dataset.act === 'print-pres') {
      asegurarCampos(p);
      imprimirPresupuesto(p);
      return;
    }
    if (b.dataset.act === 'dup-pres') {
      const copy = JSON.parse(JSON.stringify(p));
      Object.assign(copy, { id: uid(), numero: siguienteNumero(), fecha: today(), estado: 'borrador' });
      DB.presupuestos.push(copy);
      save();
      toast('Presupuesto duplicado: ' + copy.numero);
      renderListaPresupuestos();
    }
    if (b.dataset.act === 'del-pres' && confirm(`¿Eliminar el presupuesto ${p.numero}?`)) {
      DB.presupuestos = DB.presupuestos.filter((x) => x.id !== p.id);
      save();
      renderListaPresupuestos();
    }
    return;
  }
  const row = e.target.closest('[data-open]');
  if (row) {
    editingId = row.dataset.open;
    renderEditor();
  }
});

// ---------- Editor de presupuesto ----------
function curPres() {
  return DB.presupuestos.find((p) => p.id === editingId);
}

// ---------- Precio del combustible ----------
const fmtLitro = (n) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(n || 0);
const precioLitroHoy = (tipo) => num(tipo === 'gasolina' ? DB.ajustes.precioGasolina : DB.ajustes.precioGasoleo);
let combBuscando = false;
// Descarga la media de España como mucho cada 6 horas (o siempre si se pide)
async function actualizarPreciosCombustible(forzar) {
  const a = DB.ajustes;
  if (!hasApi || !window.api.preciosCombustible || combBuscando) return false;
  if (!forzar && Date.now() - num(a.preciosCombustibleAuto) < 6 * 3600 * 1000) return false;
  combBuscando = true;
  pintarPreciosCombustible();
  try {
    const r = await window.api.preciosCombustible();
    a.precioGasoleo = r.gasoleo;
    a.precioGasolina = r.gasolina;
    a.preciosCombustibleFecha = r.fecha || new Date().toLocaleString('es-ES');
    a.preciosCombustibleAuto = Date.now();
    save();
    if (forzar) toast(`⛽ Precio de hoy: gasóleo ${fmtLitro(r.gasoleo)}/L · gasolina ${fmtLitro(r.gasolina)}/L`);
    return true;
  } catch (e) {
    if (forzar) toast('No se ha podido consultar el precio del combustible (¿sin internet?). Se usa el último guardado.');
    return false;
  } finally {
    combBuscando = false;
    pintarPreciosCombustible();
  }
}
function pintarPreciosCombustible() {
  const el = $('#combHoy');
  if (!el) return;
  const a = DB.ajustes;
  el.innerHTML = combBuscando
    ? '⛽ Consultando el precio de hoy…'
    : `⛽ Gasóleo <b>${fmtLitro(a.precioGasoleo)}</b>/L · Gasolina <b>${fmtLitro(a.precioGasolina)}</b>/L ` +
      (a.preciosCombustibleFecha
        ? `<span class="muted">(media de España, ${esc(String(a.preciosCombustibleFecha).split(' ')[0])})</span>`
        : '<span class="muted">(aproximado)</span>');
}

function renderEditor() {
  const p = curPres();
  if (!p) {
    editingId = null;
    return renderListaPresupuestos();
  }
  if (asegurarCampos(p)) save();
  $('#presLista').classList.add('hidden');
  const ed = $('#presEditor');
  ed.classList.remove('hidden');
  const u = p.unidad;
  const uLabel = u === 'horas' ? 'Horas' : 'Días';

  ed.innerHTML = `
  <header class="view-head">
    <div style="display:flex;align-items:center;gap:12px">
      <button class="btn" data-act="volver">← Volver</button>
      <h1>Presupuesto ${esc(p.numero)}</h1>
      <select data-f="estado" style="width:auto">
        ${['borrador', 'enviado', 'aceptado', 'rechazado'].map((s) => `<option value="${s}" ${p.estado === s ? 'selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}
      </select>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn" data-act="pdf">📄 Descargar PDF</button>
      <button class="btn" data-act="imprimir">🖨️ Imprimir</button>
    </div>
  </header>

  <div class="editor-layout">
    <div>
      <div class="panel">
        <h2>Datos del cliente y del evento</h2>
        <div class="form-grid">
          <label>Cliente<input data-f="cliente" value="${esc(p.cliente)}" placeholder="Nombre o empresa" /></label>
          <label>NIF / CIF cliente<input data-f="clienteCif" value="${esc(p.clienteCif)}" /></label>
          <label>Contacto (email / tel.)<input data-f="clienteContacto" value="${esc(p.clienteContacto)}" /></label>
          <label>Evento<input data-f="evento" value="${esc(p.evento)}" placeholder="Ej: Concierto, boda, congreso…" /></label>
          <label>Lugar<input data-f="lugar" value="${esc(p.lugar)}" /></label>
          <label>Nº presupuesto<input data-f="numero" value="${esc(p.numero)}" /></label>
          <label>Fecha presupuesto<input type="date" data-f="fecha" value="${esc(p.fecha)}" /></label>
          <label>Fecha inicio evento<input type="date" data-f="fechaInicio" value="${esc(p.fechaInicio)}" /></label>
          <label>Fecha fin evento<input type="date" data-f="fechaFin" value="${esc(p.fechaFin)}" /></label>
        </div>
        <div class="section-title">Duración del evento</div>
        <div class="duracion-box">
          <div class="seg">
            <button data-act="unidad" data-u="dias" class="${u === 'dias' ? 'on' : ''}">Por días</button>
            <button data-act="unidad" data-u="horas" class="${u === 'horas' ? 'on' : ''}">Por horas</button>
          </div>
          <label>${uLabel}<input type="number" min="0" step="0.5" data-f="duracion" value="${esc(p.duracion)}" /></label>
          <span class="muted" style="padding-bottom:9px">El material usa el precio por ${u === 'horas' ? 'hora' : 'día'} de tu inventario.</span>
        </div>
      </div>

      <div class="panel">
        <div class="section-head">
          <h2 style="margin:0">🎥 Material</h2>
          <div class="right">
            <span class="subtotal" id="stMat"></span>
            <button class="btn primary small" data-act="add-mat">+ Añadir material</button>
          </div>
        </div>
        <div class="table-wrap"><table class="grid" id="tMat"></table></div>
        <div class="row"><label style="flex-direction:row;align-items:center;gap:8px">Descuento sobre material (%)<input type="number" min="0" max="100" step="0.5" data-f="descuentoMaterial" value="${esc(p.descuentoMaterial)}" style="width:90px" /></label></div>
      </div>

      <div class="panel">
        <div class="section-head">
          <h2 style="margin:0">👷 Personal</h2>
          <div class="right">
            <span class="subtotal" id="stPers"></span>
            <select id="selRol" style="width:auto">
              <option value="">+ Añadir puesto…</option>
              ${DB.roles.map((r) => `<option value="${r.id}">${esc(r.nombre)}</option>`).join('')}
              <option value="__libre">Otro (escribir)…</option>
            </select>
          </div>
        </div>
        <div class="table-wrap"><table class="grid" id="tPers"></table></div>
      </div>

      <div class="panel">
        <div class="section-head">
          <h2 style="margin:0">🔌 Cableado necesario</h2>
          <div class="right">
            <span class="subtotal" id="stCab"></span>
            <button class="btn small" data-act="add-cab">+ Añadir cables</button>
          </div>
        </div>
        <div class="row" style="margin:0 0 10px;flex-wrap:wrap">
          <span class="muted">Cobrar el cableado:</span>
          <div class="seg" id="segCab">
            <button data-act="cabmodo" data-m="tarifa">Según tarifa</button>
            <button data-act="cabmodo" data-m="fijo">Precio fijo</button>
            <button data-act="cabmodo" data-m="gratis">Gratis</button>
          </div>
          <label id="cabFijoBox" style="flex-direction:row;align-items:center;gap:6px">Precio total (€)<input type="number" min="0" step="0.01" data-f="cableadoPrecio" value="${esc(p.cableadoPrecio)}" style="width:110px" /></label>
        </div>
        <div class="table-wrap"><table class="grid" id="tCab"></table></div>
        <p class="muted" style="margin:0;font-size:12px">Aquí van todos los materiales de la categoría <em>Cables</em>. En la factura salen desglosados como “Cableado necesario”.</p>
      </div>

      <div class="panel">
        <div class="section-head">
          <h2 style="margin:0">📡 Retransmisión del evento</h2>
          <div class="right">
            <span class="subtotal" id="stRet"></span>
            <button class="btn small" data-act="add-ret">+ Otro canal</button>
          </div>
        </div>
        <div class="table-wrap"><table class="grid" id="tRet"></table></div>
      </div>

      <div class="panel">
        <div class="section-head">
          <h2 style="margin:0">🚚 Transporte</h2>
          <div class="right">
            <span class="subtotal" id="stTrans"></span>
            <button class="btn small" data-act="add-km">+ Combustible por km</button>
            <button class="btn small" data-act="add-trans">+ Importe fijo</button>
          </div>
        </div>
        <div class="comb-hoy"><span id="combHoy"></span>
          <button class="btn small" data-act="comb-hoy" title="Consultar la media de España y aplicarla a este presupuesto">↻ Usar precio de hoy</button></div>
        <div class="table-wrap"><table class="grid" id="tTrans"></table></div>
      </div>

      <div class="panel">
        <h2>Notas para el cliente</h2>
        <textarea data-f="notas" rows="3" placeholder="Aparecerán en el PDF">${esc(p.notas)}</textarea>
      </div>
    </div>

    <div class="summary">
      <div class="panel" id="resumen"></div>
      <div class="panel comp-box" id="resumenComp"></div>
    </div>
  </div>`;

  renderLineas();
}

function renderLineas() {
  const p = curPres();
  const c = calcular(p);
  const uCorto = p.unidad === 'horas' ? 'h' : 'días';

  // Material
  let h = `<thead><tr><th>Material</th><th class="num">Cant.</th><th class="num">Precio/${p.unidad === 'horas' ? 'hora' : 'día'}</th><th class="num">${p.unidad === 'horas' ? 'Horas' : 'Días'}</th><th class="num">Importe</th><th></th></tr></thead><tbody>`;
  const filaMat = (l) => {
    const i = l.idx;
    const m = matById(l.materialId);
    const stockWarn = m && num(l.cantidad) > num(m.stock) ? `<span class="tag bad" title="Solo tienes ${m.stock} en stock">stock ${fmtNum(m.stock)}</span>` : '';
    const noPrice = !num(precioLinea(l, p.unidad)) ? `<span class="tag bad">sin precio/${p.unidad === 'horas' ? 'hora' : 'día'}</span>` : '';
    return `<tr>
      <td><div class="mat-cell">${thumb(m, l.categoria, 'sm')}<div><strong>${esc(l.nombre)}</strong> <span class="muted">${esc(l.categoria || '')}</span> ${stockWarn} ${noPrice}</div></div></td>
      <td class="num"><input type="number" min="0" step="1" data-l="materiales" data-i="${i}" data-k="cantidad" value="${esc(l.cantidad)}" /></td>
      <td class="num"><input type="number" min="0" step="0.01" data-l="materiales" data-i="${i}" data-k="${p.unidad === 'horas' ? 'precioHora' : 'precioDia'}" value="${esc(precioLinea(l, p.unidad) ?? '')}" /></td>
      <td class="num"><input type="number" min="0" step="0.5" data-l="materiales" data-i="${i}" data-k="dur" value="${l.dur != null ? esc(l.dur) : ''}" placeholder="${fmtNum(num(p.duracion))}" title="Vacío = duración del evento" /></td>
      <td class="num"><strong>${eur(l.total)}</strong></td>
      <td class="actions"><button class="icon-btn" data-del="materiales" data-i="${i}" title="Quitar">✕</button></td></tr>`;
  };
  if (!c.lineasMat.length) h += `<tr><td colspan="6" class="empty">Añade material desde tu inventario.</td></tr>`;
  c.lineasMat.forEach((l) => (h += filaMat(l)));
  $('#tMat').innerHTML = h + '</tbody>';
  $('#stMat').textContent = eur(c.matNeto);

  // Cableado necesario
  const cabHead = h.slice(0, h.indexOf('<tbody>') + 7).replace('<th>Material</th>', '<th>Cable</th>');
  let hc = cabHead;
  if (!c.lineasCab.length) hc += `<tr><td colspan="6" class="empty">Sin cables. Pulsa “+ Añadir cables”.</td></tr>`;
  c.lineasCab.forEach((l) => (hc += filaMat(l)));
  $('#tCab').innerHTML = hc + '</tbody>';
  $$('#segCab button').forEach((b) => b.classList.toggle('on', b.dataset.m === c.cabModo));
  $('#cabFijoBox').classList.toggle('hidden', c.cabModo !== 'fijo');
  $('#stCab').textContent = c.lineasCab.length && c.cabModo === 'gratis' ? 'GRATIS' : eur(c.cabTotal);
  if (c.cabModo !== 'tarifa') $$('#tCab td:nth-child(5) strong').forEach((x) => (x.style.textDecoration = 'line-through', x.style.opacity = '.45'));

  // Retransmisión
  let hr = `<thead><tr><th>Incluir</th><th>Canal</th><th class="num">Precio (€)</th><th>Gratis</th><th class="num">Importe</th><th></th></tr></thead><tbody>`;
  p.retransmision.forEach((r, i) => {
    hr += `<tr class="${r.activo ? '' : 'off'}">
      <td><input type="checkbox" data-l="retransmision" data-i="${i}" data-k="activo" ${r.activo ? 'checked' : ''} style="width:auto" /></td>
      <td>${r.fijo ? `<strong>${esc(r.nombre)}</strong>` : `<input data-l="retransmision" data-i="${i}" data-k="nombre" value="${esc(r.nombre)}" />`}</td>
      <td class="num"><input type="number" min="0" step="0.01" data-l="retransmision" data-i="${i}" data-k="precio" value="${esc(r.precio)}" ${r.gratis ? 'disabled' : ''} /></td>
      <td><label style="flex-direction:row;align-items:center;gap:6px;color:var(--text)"><input type="checkbox" data-l="retransmision" data-i="${i}" data-k="gratis" ${r.gratis ? 'checked' : ''} style="width:auto" />Gratis</label></td>
      <td class="num"><strong>${!r.activo ? '<span class="muted">—</span>' : r.gratis ? '<span class="tag good">GRATIS</span>' : eur(r.precio)}</strong></td>
      <td class="actions">${r.fijo ? '' : `<button class="icon-btn" data-del="retransmision" data-i="${i}" title="Quitar">✕</button>`}</td></tr>`;
  });
  $('#tRet').innerHTML = hr + '</tbody>';
  $('#stRet').textContent = eur(c.retransTotal);

  // Personal
  h = `<thead><tr><th>Puesto</th><th class="num">Personas</th><th>Unidad</th><th class="num">Tarifa</th><th class="num">Duración</th><th class="num">Importe</th><th></th></tr></thead><tbody>`;
  if (!c.personal.length) h += `<tr><td colspan="7" class="empty">Sin personal. Usa el selector “+ Añadir puesto”.</td></tr>`;
  c.personal.forEach((r, i) => {
    h += `<tr>
      <td><input data-l="personal" data-i="${i}" data-k="rol" value="${esc(r.rol)}" /></td>
      <td class="num"><input type="number" min="0" step="1" data-l="personal" data-i="${i}" data-k="personas" value="${esc(r.personas)}" /></td>
      <td><select data-l="personal" data-i="${i}" data-k="unidad" style="width:auto">
        <option value="dias" ${r.unidad === 'dias' ? 'selected' : ''}>€/día</option>
        <option value="horas" ${r.unidad === 'horas' ? 'selected' : ''}>€/hora</option></select></td>
      <td class="num"><input type="number" min="0" step="0.01" data-l="personal" data-i="${i}" data-k="tarifa" value="${esc(r.tarifa)}" /></td>
      <td class="num"><input type="number" min="0" step="0.5" data-l="personal" data-i="${i}" data-k="dur" value="${esc(r.dur)}" /> <span class="muted">${r.unidad === 'horas' ? 'h' : 'días'}</span></td>
      <td class="num"><strong>${eur(r.total)}</strong></td>
      <td class="actions"><button class="icon-btn" data-del="personal" data-i="${i}" title="Quitar">✕</button></td></tr>`;
  });
  $('#tPers').innerHTML = h + '</tbody>';
  $('#stPers').textContent = eur(c.persTotal);

  // Transporte
  h = `<thead><tr><th>Concepto</th><th class="num">Cantidad</th><th>Unidad</th><th class="num">Precio</th><th class="num">Importe</th><th></th></tr></thead><tbody>`;
  if (!c.transporte.length) h += `<tr><td colspan="6" class="empty">Sin transporte.</td></tr>`;
  c.transporte.forEach((t, i) => {
    if (t.tipo === 'combustible') {
      h += `<tr class="fila-comb">
      <td><input data-l="transporte" data-i="${i}" data-k="concepto" value="${esc(t.concepto)}" /></td>
      <td class="num"><input type="number" min="0" step="1" data-l="transporte" data-i="${i}" data-k="cantidad" value="${esc(t.cantidad)}" title="Kilómetros totales (ida y vuelta)" /><div class="muted small">km</div></td>
      <td><select data-l="transporte" data-i="${i}" data-k="combustible">
          <option value="gasoleo"${t.combustible !== 'gasolina' ? ' selected' : ''}>⛽ Gasóleo</option>
          <option value="gasolina"${t.combustible === 'gasolina' ? ' selected' : ''}>⛽ Gasolina</option></select>
        <div class="muted small"><input type="number" min="0" step="0.1" data-l="transporte" data-i="${i}" data-k="consumo" value="${esc(t.consumo)}" style="width:58px" title="Consumo del vehículo" /> L/100 km</div></td>
      <td class="num"><input type="number" min="0" step="0.001" data-l="transporte" data-i="${i}" data-k="precioLitro" value="${esc(t.precioLitro)}" title="Precio del litro" /><div class="muted small">€ por litro de ${t.combustible === 'gasolina' ? 'gasolina' : 'gasóleo'}</div></td>
      <td class="num"><strong>${eur(t.total)}</strong><div class="muted small">${fmtNum(t.cantidad)} km × ${fmtNum(t.consumo)} L/100 km = ${fmtNum(t.litros)} L</div></td>
      <td class="actions"><button class="icon-btn" data-del="transporte" data-i="${i}" title="Quitar">✕</button></td></tr>`;
      return;
    }
    h += `<tr>
      <td><input data-l="transporte" data-i="${i}" data-k="concepto" value="${esc(t.concepto)}" /></td>
      <td class="num"><input type="number" min="0" step="1" data-l="transporte" data-i="${i}" data-k="cantidad" value="${esc(t.cantidad)}" /></td>
      <td><input data-l="transporte" data-i="${i}" data-k="unidad" value="${esc(t.unidad)}" style="width:100px" /></td>
      <td class="num"><input type="number" min="0" step="0.01" data-l="transporte" data-i="${i}" data-k="precio" value="${esc(t.precio)}" /></td>
      <td class="num"><strong>${eur(t.total)}</strong></td>
      <td class="actions"><button class="icon-btn" data-del="transporte" data-i="${i}" title="Quitar">✕</button></td></tr>`;
  });
  $('#tTrans').innerHTML = h + '</tbody>';
  pintarPreciosCombustible();
  $('#stTrans').textContent = eur(c.transTotal);

  renderResumen();
}

function renderResumen() {
  const p = curPres();
  const c = calcular(p);
  $('#resumen').innerHTML = `
    <h2>Resumen</h2>
    <div class="sum-line"><span>Material</span><span>${eur(c.matBruto)}</span></div>
    ${c.descuento ? `<div class="sum-line sub"><span>Descuento material (${fmtNum(p.descuentoMaterial)}%)</span><span>−${eur(c.descuento)}</span></div>` : ''}
    ${c.lineasCab.length ? `<div class="sum-line"><span>Cableado necesario</span><span>${c.cabModo === 'gratis' ? '<span class="tag good">GRATIS</span>' : eur(c.cabTotal)}</span></div>` : ''}
    <div class="sum-line"><span>Personal</span><span>${eur(c.persTotal)}</span></div>
    <div class="sum-line"><span>Transporte</span><span>${eur(c.transTotal)}</span></div>
    ${c.retrans.length ? `<div class="sum-line"><span>Retransmisión</span><span>${c.retransTotal ? eur(c.retransTotal) : '<span class="tag good">GRATIS</span>'}</span></div>` : ''}
    <div class="sum-line base"><span>Base imponible</span><span>${eur(c.base)}</span></div>
    <div class="sum-line"><span>IVA <input type="number" min="0" step="0.01" data-f="iva" value="${esc(p.iva)}" /> %</span><span>${eur(c.iva)}</span></div>
    <div class="sum-line total"><span>TOTAL</span><span>${eur(c.total)}</span></div>
    <div class="sum-line sub"><span>Duración</span><span>${fmtNum(p.duracion)} ${unidadTxt(p.unidad, num(p.duracion))}</span></div>`;

  let comp = '<h2>📊 Material vs. competencia</h2>';
  if (!c.lineasMat.length) comp += '<p class="muted">Añade material para ver la comparativa.</p>';
  else if (!c.compTotal) comp += `<p class="muted">Ningún material de este presupuesto tiene precio de competencia por ${p.unidad === 'horas' ? 'hora' : 'día'}.</p>`;
  else {
    const d = ((c.matConComp - c.compTotal) / c.compTotal) * 100;
    comp += `
      <div class="sum-line"><span>Tu precio (material)</span><span>${eur(c.matConComp)}</span></div>
      <div class="sum-line"><span>Competencia estimada</span><span>${eur(c.compTotal)}</span></div>
      <div class="sum-line base"><span>Diferencia</span><span class="tag ${d < 0 ? 'good' : d > 0 ? 'bad' : ''}">${eur(c.matConComp - c.compTotal)} (${pct(d)})</span></div>
      <p class="muted" style="margin:8px 0 0">${d < 0 ? 'Eres más barato que la competencia.' : d > 0 ? 'Eres más caro que la competencia.' : 'Mismo precio que la competencia.'}${c.compFaltan ? ` ${c.compFaltan} línea(s) sin precio de competencia no se incluyen.` : ''}</p>`;
  }
  $('#resumenComp').innerHTML = comp;
}

// Eventos del editor (delegados)
const editor = $('#presEditor');

editor.addEventListener('input', (e) => {
  const t = e.target;
  const p = curPres();
  if (!p) return;
  if (t.dataset.f) {
    const f = t.dataset.f;
    p[f] = t.type === 'number' ? num(t.value) : t.value;
    save();
    if (['duracion', 'descuentoMaterial', 'iva', 'cableadoPrecio'].includes(f)) renderLineasKeepFocus();
    return;
  }
  if (t.dataset.l) {
    const line = p[t.dataset.l][+t.dataset.i];
    const k = t.dataset.k;
    if (t.type === 'checkbox') line[k] = t.checked;
    else if (t.type === 'number') line[k] = k === 'dur' && t.dataset.l === 'materiales' ? optNum(t.value) : num(t.value);
    else line[k] = t.value;
    if (t.dataset.l === 'transporte' && k === 'combustible') line.precioLitro = precioLitroHoy(line.combustible);
    if (t.dataset.l === 'personal' && k === 'unidad') {
      // al cambiar unidad, proponer la tarifa por defecto del puesto
      const r = DB.roles.find((x) => x.nombre === line.rol);
      if (r) line.tarifa = line.unidad === 'horas' ? r.tarifaHora : r.tarifaDia;
    }
    save();
    // al marcar un precio en retransmisión, se incluye el canal automáticamente
    if (t.dataset.l === 'retransmision' && (k === 'precio' || k === 'gratis') && (num(line.precio) || line.gratis)) line.activo = true;
    if (t.type === 'number' || t.type === 'checkbox' || t.tagName === 'SELECT') renderLineasKeepFocus();
  }
});

editor.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'selRol') {
    const v = t.value;
    t.value = '';
    if (!v) return;
    const p = curPres();
    const r = DB.roles.find((x) => x.id === v);
    const unidad = p.unidad;
    p.personal.push({
      rol: r ? r.nombre : 'Nuevo puesto',
      personas: 1,
      unidad,
      tarifa: r ? (unidad === 'horas' ? r.tarifaHora : r.tarifaDia) : 0,
      dur: num(p.duracion),
    });
    save();
    renderLineas();
    if (!r) {
      const inputs = $$('#tPers input[data-k=rol]');
      const last = inputs[inputs.length - 1];
      last.focus();
      last.select();
    }
  }
});

// Redibuja tablas y resumen sin perder el foco del input activo
function renderLineasKeepFocus() {
  const a = document.activeElement;
  const sel = a && a.dataset ? { l: a.dataset.l, i: a.dataset.i, k: a.dataset.k, f: a.dataset.f, pos: a.selectionStart } : null;
  renderLineas();
  if (!sel) return;
  let q = null;
  if (sel.l) q = `[data-l="${sel.l}"][data-i="${sel.i}"][data-k="${sel.k}"]`;
  else if (sel.f) q = `[data-f="${sel.f}"]`;
  const el = q && $(q, editor);
  if (el) {
    el.focus();
    try {
      if (el.type === 'number') {
        // los campos numéricos no admiten mover el cursor: se cambia un instante a texto para dejarlo al final
        const n = el.value.length;
        el.type = 'text';
        el.setSelectionRange(n, n);
        el.type = 'number';
      } else if (sel.pos != null) el.setSelectionRange(sel.pos, sel.pos);
    } catch (_) {
      /* sin selección posible */
    }
  }
}

editor.addEventListener('click', (e) => {
  const p = curPres();
  const del = e.target.closest('[data-del]');
  if (del) {
    p[del.dataset.del].splice(+del.dataset.i, 1);
    save();
    renderLineas();
    return;
  }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  if (act === 'volver') {
    editingId = null;
    renderListaPresupuestos();
  }
  if (act === 'unidad') {
    if (p.unidad === b.dataset.u) return;
    p.unidad = b.dataset.u;
    save();
    renderEditor();
  }
  if (act === 'add-mat') openPickerModal();
  if (act === 'add-cab') openPickerModal('Cables');
  if (act === 'cabmodo') {
    p.cableadoModo = b.dataset.m;
    save();
    renderLineas();
  }
  if (act === 'add-ret') {
    p.retransmision.push({ nombre: 'Otro canal', precio: 0, activo: true, gratis: false, fijo: false });
    save();
    renderLineas();
    const ins = $$('#tRet input[data-k=nombre]');
    if (ins.length) {
      ins[ins.length - 1].focus();
      ins[ins.length - 1].select();
    }
  }
  if (act === 'add-km') {
    p.transporte.push({
      tipo: 'combustible', concepto: 'Combustible (ida y vuelta)', cantidad: 0, unidad: 'km',
      combustible: 'gasoleo', consumo: num(DB.ajustes.consumo) || 6, precioLitro: precioLitroHoy('gasoleo'),
    });
    save();
    renderLineas();
    const kms = $$('#tTrans input[data-k=cantidad]');
    if (kms.length) kms[kms.length - 1].select();
  }
  if (act === 'add-trans') {
    p.transporte.push({ concepto: 'Transporte de material', cantidad: 1, unidad: 'servicio', precio: 0 });
    save();
    renderLineas();
  }
  if (act === 'comb-hoy') {
    actualizarPreciosCombustible(true).then(() => {
      p.transporte.forEach((t) => {
        if (t.tipo === 'combustible') t.precioLitro = precioLitroHoy(t.combustible);
      });
      save();
      renderLineas();
    });
  }
  if (act === 'pdf') exportarPdf(p);
  if (act === 'imprimir') imprimirPresupuesto(p);
});

// Selector de material
function openPickerModal(catInicial) {
  const p = curPres();
  openModal(
    `<h2>Añadir material al presupuesto</h2>
    <div class="toolbar">
      <input type="search" id="pkBuscar" placeholder="Buscar material…" />
      <select id="pkCat"></select>
    </div>
    <div class="picker-list" id="pkList"></div>
    <p class="muted">Indica la cantidad de cada material y pulsa “Añadir seleccionados”.</p>
    <div class="modal-foot">
      <button class="btn" data-close>Cancelar</button>
      <button class="btn primary" id="pkAdd">Añadir seleccionados</button>
    </div>`,
    (root) => {
      fillCategoriaSelect($('#pkCat', root));
      if (catInicial) $('#pkCat', root).value = catInicial;
      const qty = {};
      const draw = () => {
        const list = filtrarMateriales($('#pkBuscar', root).value, $('#pkCat', root).value);
        $('#pkList', root).innerHTML = list.length
          ? list
              .map((m) => {
                const yaEn = p.materiales.find((l) => l.materialId === m.id);
                const price = p.unidad === 'horas' ? m.precioHora : m.precioDia;
                return `<div class="picker-item">
              ${thumb(m)}<div class="name"><strong>${esc(m.nombre)}</strong><br/><span class="muted">${esc(m.categoria)} · stock ${fmtNum(m.stock)} · ${price != null ? eur(price) + (p.unidad === 'horas' ? '/hora' : '/día') : 'sin precio por hora'}</span>
              ${yaEn ? ` <span class="tag">ya hay ${fmtNum(yaEn.cantidad)}</span>` : ''}</div>
              <button class="icon-btn" data-step="-1" data-id="${m.id}">➖</button>
              <input type="number" min="0" step="1" data-q="${m.id}" value="${qty[m.id] || 0}" />
              <button class="icon-btn" data-step="1" data-id="${m.id}">➕</button>
            </div>`;
              })
              .join('')
          : '<div class="picker-item muted">No se ha encontrado material. Añádelo primero en el Inventario.</div>';
      };
      draw();
      $('#pkBuscar', root).addEventListener('input', draw);
      $('#pkCat', root).addEventListener('change', draw);
      $('#pkList', root).addEventListener('input', (e) => {
        if (e.target.dataset.q) qty[e.target.dataset.q] = Math.max(0, num(e.target.value));
      });
      $('#pkList', root).addEventListener('click', (e) => {
        const s = e.target.closest('[data-step]');
        if (!s) return;
        const id = s.dataset.id;
        qty[id] = Math.max(0, (qty[id] || 0) + +s.dataset.step);
        $(`[data-q="${id}"]`, root).value = qty[id];
      });
      $('[data-close]', root).addEventListener('click', closeModal);
      $('#pkAdd', root).addEventListener('click', () => {
        let added = 0;
        for (const [id, q] of Object.entries(qty)) {
          if (!q) continue;
          const m = matById(id);
          const exist = p.materiales.find((l) => l.materialId === id);
          if (exist) exist.cantidad = num(exist.cantidad) + q;
          else
            p.materiales.push({
              materialId: id,
              nombre: m.nombre,
              categoria: m.categoria,
              cantidad: q,
              precioDia: m.precioDia,
              precioHora: m.precioHora,
              dur: null,
            });
          added++;
        }
        save();
        closeModal();
        renderLineas();
        if (added) toast(`${added} material(es) añadido(s)`);
      });
    }
  );
}

// ---------- PDF ----------
function htmlPresupuesto(p) {
  const c = calcular(p);
  const a = DB.ajustes;
  const uTxt = (n) => unidadTxt(p.unidad, n);
  const validezHasta = (() => {
    const d = new Date((p.fecha || today()) + 'T00:00:00');
    d.setDate(d.getDate() + num(a.validez));
    return d.toLocaleDateString('es-ES');
  })();

  const conFotos = a.fotosPdf !== 'no' && c.lineas.some((l) => (matById(l.materialId) || {}).foto);
  const fotoPdf = (l) => {
    const m = matById(l.materialId);
    return m && m.foto ? `<img class="ft" src="${m.foto}" alt="" />` : '<span class="ft"></span>';
  };
  // agrupar material por categoría
  const grupos = {};
  c.lineasMat.forEach((l) => (grupos[l.categoria || 'Otros'] = grupos[l.categoria || 'Otros'] || []).push(l));
  // Cableado necesario (desglosado)
  const cabTarifa = c.cabModo === 'tarifa';
  const cabRows = c.lineasCab
    .map((l) => `<tr><td>${conFotos ? fotoPdf(l) : ''}${esc(l.nombre)}</td><td class="n">${fmtNum(l.cantidad)}</td><td class="n">${cabTarifa ? eur(l.precio) : ''}</td><td class="n">${cabTarifa ? fmtNum(l.d) + ' ' + uTxt(l.d) : ''}</td><td class="n">${cabTarifa ? eur(l.total) : ''}</td></tr>`)
    .join('');
  const cabTotalTxt = c.cabModo === 'gratis' ? '<span class="gratis">GRATIS</span>' : eur(c.cabTotal);
  const retRows = c.retrans
    .map((r) => `<tr><td>Retransmisión por ${esc(r.nombre)}</td><td class="n">${r.gratis ? '<span class="gratis">GRATIS</span>' : eur(r.total)}</td></tr>`)
    .join('');
  let matRows = '';
  for (const [cat, ls] of Object.entries(grupos)) {
    matRows += `<tr class="cat"><td colspan="5">${esc(cat)}</td></tr>`;
    for (const l of ls)
      matRows += `<tr><td>${conFotos ? fotoPdf(l) : ''}${esc(l.nombre)}</td><td class="n">${fmtNum(l.cantidad)}</td><td class="n">${eur(l.precio)}</td><td class="n">${fmtNum(l.d)} ${uTxt(l.d)}</td><td class="n">${eur(l.total)}</td></tr>`;
  }
  const persRows = c.personal
    .map((r) => `<tr><td>${esc(r.rol)}</td><td class="n">${fmtNum(r.personas)}</td><td class="n">${eur(r.tarifa)}/${r.unidad === 'horas' ? 'h' : 'día'}</td><td class="n">${fmtNum(r.dur)} ${unidadTxt(r.unidad, num(r.dur))}</td><td class="n">${eur(r.total)}</td></tr>`)
    .join('');
  const transRows = c.transporte
    .map((t) =>
      t.tipo === 'combustible'
        ? `<tr><td>${esc(t.concepto)}<br/><small>${t.combustible === 'gasolina' ? 'Gasolina' : 'Gasóleo'} · ${fmtNum(t.consumo)} L/100 km · ${fmtNum(t.litros)} L</small></td><td class="n">${fmtNum(t.cantidad)} km</td><td class="n">${fmtLitro(t.precioLitro)}/L</td><td></td><td class="n">${eur(t.total)}</td></tr>`
        : `<tr><td>${esc(t.concepto)}</td><td class="n">${fmtNum(t.cantidad)} ${esc(t.unidad)}</td><td class="n">${eur(t.precio)}</td><td></td><td class="n">${eur(t.total)}</td></tr>`
    )
    .join('');

  const empresa = [a.cif && 'NIF: ' + a.cif, a.direccion, a.telefono, a.email, a.web].filter(Boolean).map(esc).join('<br/>');
  const cliente = [p.clienteCif && 'NIF: ' + p.clienteCif, p.clienteContacto].filter(Boolean).map(esc).join('<br/>');
  const fechasEvento = p.fechaInicio ? fmtDate(p.fechaInicio) + (p.fechaFin && p.fechaFin !== p.fechaInicio ? ' – ' + fmtDate(p.fechaFin) : '') : '';

  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Presupuesto ${esc(p.numero)}</title>
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1d2230; font-size: 11px; margin: 0; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 4px solid #edc238; padding-bottom: 14px; margin-bottom: 18px; }
  .top h1 { font-size: 22px; margin: 0 0 6px; }
  .doc { text-align: right; }
  .doc .t { font-size: 24px; font-weight: 800; color: #1d2230; letter-spacing: .04em; }
  .brandrow { display: flex; gap: 14px; align-items: center; }
  .brandrow .logo { width: 62px; height: 62px; }
  img.ft, span.ft { width: 34px; height: 26px; object-fit: contain; vertical-align: middle; margin-right: 8px; display: inline-block; border-radius: 3px; }
  .muted { color: #6b7385; }
  .boxes { display: flex; gap: 14px; margin-bottom: 18px; }
  .box { flex: 1; background: #f6f7f9; border-radius: 8px; padding: 10px 12px; }
  .box h3 { margin: 0 0 6px; font-size: 10px; text-transform: uppercase; letter-spacing: .06em; color: #6b7385; }
  .box .big { font-size: 13px; font-weight: 700; margin-bottom: 3px; }
  h2 { font-size: 12px; text-transform: uppercase; letter-spacing: .05em; margin: 18px 0 6px; color: #1d2230; border-left: 4px solid #edc238; padding-left: 8px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 9.5px; text-transform: uppercase; color: #6b7385; border-bottom: 1.5px solid #1d2230; padding: 5px 6px; }
  td { padding: 5px 6px; border-bottom: 1px solid #e3e6ec; }
  .n { text-align: right; white-space: nowrap; }
  tr.cat td { background: #f6f7f9; font-weight: 700; font-size: 10px; color: #6b7385; }
  tr.sub td { font-weight: 700; border-bottom: 0; }
  tr { page-break-inside: avoid; }
  .gratis { color: #1f9d55; font-weight: 800; letter-spacing: .04em; }
  .totals { margin-left: auto; width: 290px; margin-top: 20px; page-break-inside: avoid; }
  .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
  .totals .base { border-top: 1px solid #c4c9d4; margin-top: 4px; padding-top: 7px; font-weight: 700; }
  .totals .total { border-top: 2px solid #1d2230; margin-top: 6px; padding-top: 8px; font-size: 16px; font-weight: 800; }
  .notes { margin-top: 24px; font-size: 10px; color: #4a5162; white-space: pre-wrap; page-break-inside: avoid; }
  .notes h3 { font-size: 10px; text-transform: uppercase; color: #6b7385; margin: 12px 0 4px; }
</style></head><body>
  <div class="top">
    <div class="brandrow">${window.LOGO_DATAURL ? `<img class="logo" src="${window.LOGO_DATAURL}" alt="" />` : ''}<div><h1>${esc(a.empresa || 'LaProductora')}</h1><div class="muted">${empresa}</div></div></div>
    <div class="doc"><div class="t">PRESUPUESTO</div><div><strong>Nº ${esc(p.numero)}</strong></div><div class="muted">Fecha: ${fmtDate(p.fecha)}<br/>Válido hasta: ${validezHasta}</div></div>
  </div>
  <div class="boxes">
    <div class="box"><h3>Cliente</h3><div class="big">${esc(p.cliente) || '—'}</div><div class="muted">${cliente}</div></div>
    <div class="box"><h3>Evento</h3><div class="big">${esc(p.evento) || '—'}</div><div class="muted">${[esc(p.lugar), fechasEvento].filter(Boolean).join('<br/>')}<br/>Duración: ${fmtNum(p.duracion)} ${uTxt(num(p.duracion))}</div></div>
  </div>

  ${c.lineasMat.length ? `<h2>Material</h2><table><thead><tr><th>Concepto</th><th class="n">Cant.</th><th class="n">Precio/${p.unidad === 'horas' ? 'hora' : 'día'}</th><th class="n">Duración</th><th class="n">Importe</th></tr></thead><tbody>${matRows}
    ${c.descuento ? `<tr><td colspan="4" class="n">Subtotal material</td><td class="n">${eur(c.matBruto)}</td></tr><tr><td colspan="4" class="n">Descuento (${fmtNum(p.descuentoMaterial)}%)</td><td class="n">−${eur(c.descuento)}</td></tr>` : ''}
    <tr class="sub"><td colspan="4" class="n">Total material</td><td class="n">${eur(c.matNeto)}</td></tr></tbody></table>` : ''}

  ${c.lineasCab.length ? `<h2>Cableado necesario</h2><table><thead><tr><th>Concepto</th><th class="n">Cant.</th><th class="n">${cabTarifa ? 'Precio/' + (p.unidad === 'horas' ? 'hora' : 'día') : ''}</th><th class="n">${cabTarifa ? 'Duración' : ''}</th><th class="n">${cabTarifa ? 'Importe' : ''}</th></tr></thead><tbody>${cabRows}
    <tr class="sub"><td colspan="4" class="n">Total cableado necesario</td><td class="n">${cabTotalTxt}</td></tr></tbody></table>` : ''}

  ${c.retrans.length ? `<h2>Retransmisión del evento</h2><table><thead><tr><th>Concepto</th><th class="n">Importe</th></tr></thead><tbody>${retRows}
    <tr class="sub"><td class="n">Total retransmisión</td><td class="n">${c.retransTotal ? eur(c.retransTotal) : '<span class="gratis">GRATIS</span>'}</td></tr></tbody></table>` : ''}

  ${c.personal.length ? `<h2>Personal técnico</h2><table><thead><tr><th>Puesto</th><th class="n">Personas</th><th class="n">Tarifa</th><th class="n">Duración</th><th class="n">Importe</th></tr></thead><tbody>${persRows}
    <tr class="sub"><td colspan="4" class="n">Total personal</td><td class="n">${eur(c.persTotal)}</td></tr></tbody></table>` : ''}

  ${c.transporte.length ? `<h2>Transporte</h2><table><thead><tr><th>Concepto</th><th class="n">Cantidad</th><th class="n">Precio</th><th></th><th class="n">Importe</th></tr></thead><tbody>${transRows}
    <tr class="sub"><td colspan="4" class="n">Total transporte</td><td class="n">${eur(c.transTotal)}</td></tr></tbody></table>` : ''}

  <div class="totals">
    ${c.lineasMat.length ? `<div><span>Material</span><span>${eur(c.matNeto)}</span></div>` : ''}
    ${c.lineasCab.length ? `<div><span>Cableado necesario</span><span>${cabTotalTxt}</span></div>` : ''}
    ${c.retrans.length ? `<div><span>Retransmisión</span><span>${c.retransTotal ? eur(c.retransTotal) : '<span class="gratis">GRATIS</span>'}</span></div>` : ''}
    ${c.personal.length ? `<div><span>Personal</span><span>${eur(c.persTotal)}</span></div>` : ''}
    ${c.transporte.length ? `<div><span>Transporte</span><span>${eur(c.transTotal)}</span></div>` : ''}
    <div class="base"><span>Base imponible</span><span>${eur(c.base)}</span></div>
    <div><span>IVA (${fmtNum(p.iva)}%)</span><span>${eur(c.iva)}</span></div>
    <div class="total"><span>TOTAL</span><span>${eur(c.total)}</span></div>
  </div>

  <div class="notes">
    ${p.notas ? `<h3>Notas</h3>${esc(p.notas)}` : ''}
    ${a.condiciones ? `<h3>Condiciones</h3>${esc(a.condiciones)}` : ''}
  </div>
</body></html>`;
}

// Versión web / móvil: se imprime desde un marco oculto. En el diálogo se puede elegir
// "Guardar como PDF" o, en el iPhone, compartir el PDF.
function imprimirWeb(html) {
  const viejo = document.getElementById('marcoImpresion');
  if (viejo) viejo.remove();
  const f = document.createElement('iframe');
  f.id = 'marcoImpresion';
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  f.onload = () => {
    setTimeout(() => {
      try {
        f.contentWindow.focus();
        f.contentWindow.print();
      } catch (e) {
        alert('No se ha podido abrir la impresión: ' + e.message);
      }
    }, 300);
  };
  f.srcdoc = html;
  document.body.appendChild(f);
  toast('Para guardarlo, elige «Guardar como PDF» en el diálogo de impresión');
}

async function imprimirPresupuesto(p) {
  const html = htmlPresupuesto(p);
  if (hasApi && window.api.printDoc) {
    toast('Abriendo la impresión…');
    const r = await window.api.printDoc(html, `Presupuesto ${p.numero}`);
    if (r && r.ok) toast('Presupuesto enviado a la impresora');
    else if (r && r.motivo && !/cancel/i.test(r.motivo)) alert('No se ha podido imprimir: ' + r.motivo);
  } else {
    imprimirWeb(html);
  }
}

async function exportarPdf(p) {
  const html = htmlPresupuesto(p);
  const nombre = `Presupuesto ${p.numero}${p.cliente ? ' - ' + p.cliente : ''}.pdf`.replace(/[\\/:*?"<>|]/g, '');
  if (hasApi) {
    const ok = await window.api.exportPdf(html, nombre).catch((e) => alert('No se ha podido guardar el PDF: ' + e.message));
    if (ok) toast('PDF guardado');
  } else {
    imprimirWeb(html);
  }
}

// =========================================================
// DOSSIER PARA CLIENTES (castellano / català)
// =========================================================
const DOSSIER_TXT = {
  es: {
    locale: 'es-ES',
    titulo: 'Dossier de material',
    subtitulo: 'Catálogo de material audiovisual de alquiler',
    actualizado: 'Actualizado',
    indice: 'Contenido',
    referencias: (n) => `${n} ${n === 1 ? 'referencia' : 'referencias'}`,
    dia: 'día',
    hora: 'hora',
    desde: 'Precio',
    unidades: (n) => `${n} ${n === 1 ? 'unidad' : 'unidades'}`,
    sinIva: 'Precios por unidad, IVA no incluido. Consúltanos tarifas para producciones de varios días, personal técnico y transporte.',
    contacto: 'Contacto',
    pideP: 'Pídenos presupuesto sin compromiso',
    intro:
      'Ponemos a tu disposición nuestro material audiovisual: cámaras, ópticas, iluminación, sonido, cableado y todo lo necesario para tu producción o evento. Todo el equipo se entrega revisado y listo para trabajar, y si lo necesitas te acompañamos con personal técnico.',
  },
  ca: {
    locale: 'ca-ES',
    titulo: 'Dossier de material',
    subtitulo: 'Catàleg de material audiovisual de lloguer',
    actualizado: 'Actualitzat',
    indice: 'Contingut',
    referencias: (n) => `${n} ${n === 1 ? 'referència' : 'referències'}`,
    dia: 'dia',
    hora: 'hora',
    desde: 'Preu',
    unidades: (n) => `${n} ${n === 1 ? 'unitat' : 'unitats'}`,
    sinIva: 'Preus per unitat, IVA no inclòs. Consulta’ns tarifes per a produccions de diversos dies, personal tècnic i transport.',
    contacto: 'Contacte',
    pideP: 'Demana’ns pressupost sense compromís',
    intro:
      'Posem a la teva disposició el nostre material audiovisual: càmeres, òptiques, il·luminació, so, cablejat i tot el necessari per a la teva producció o esdeveniment. Tot l’equip s’entrega revisat i a punt per treballar, i si ho necessites t’acompanyem amb personal tècnic.',
  },
};
const CAT_CA = {
  'Cámaras': 'Càmeres', 'Ópticas': 'Òptiques', 'Iluminación': 'Il·luminació', 'Sonido': 'So', 'Cables': 'Cables',
  'Soportes y grip': 'Suports i grip', 'Monitores': 'Monitors', 'Streaming': 'Streaming', 'Energía': 'Energia', 'Otros': 'Altres',
};
const catNombre = (c, lang) => (lang === 'ca' ? (DB.ajustes.catCa && DB.ajustes.catCa[c]) || CAT_CA[c] || c : c);

function openDossierModal() {
  const a = DB.ajustes;
  const d = a.dossier || {};
  openModal(
    `<h2>📘 Dossier de material para clientes</h2>
    <p class="muted">Genera un PDF con tu material actual, fotos y la imagen de LaProductora para enseñarlo a tus clientes.</p>
    <div class="form-grid">
      <label>Idioma<select id="dsLang">
        <option value="es">Castellano</option><option value="ca">Català</option><option value="ambos">Los dos (2 PDF)</option></select></label>
      <label>Precios<select id="dsPrecios">
        <option value="dia">Mostrar precio por día</option><option value="ambos">Precio por día y por hora</option><option value="no">No mostrar precios</option></select></label>
      <label>Unidades disponibles<select id="dsStock"><option value="no">No mostrar</option><option value="si">Mostrar</option></select></label>
    </div>
    <div class="section-title">Categorías a incluir</div>
    <div class="chips" id="dsCats">${DB.categorias
      .filter((c) => DB.materiales.some((m) => m.categoria === c))
      .map((c) => `<label class="chip" style="flex-direction:row;padding:5px 12px;color:var(--text)"><input type="checkbox" value="${esc(c)}" checked style="width:auto;margin-right:6px" />${esc(c)}</label>`)
      .join('')}</div>
    <div class="section-title">Texto de presentación</div>
    <label>Castellano<textarea id="dsIntroEs" rows="3">${esc(d.introEs ?? DOSSIER_TXT.es.intro)}</textarea></label>
    <label class="full">Català<textarea id="dsIntroCa" rows="3">${esc(d.introCa ?? DOSSIER_TXT.ca.intro)}</textarea></label>
    <p class="muted" style="font-size:12px">Los datos de contacto salen de <em>Ajustes → Datos de tu empresa</em>. Las categorías se traducen solas al catalán.</p>
    <div class="modal-foot">
      <button class="btn" data-close>Cancelar</button>
      <button class="btn primary" id="dsGo">📄 Descargar PDF</button>
    </div>`,
    (root) => {
      if (d.lang) $('#dsLang', root).value = d.lang;
      if (d.precios) $('#dsPrecios', root).value = d.precios;
      if (d.stock) $('#dsStock', root).value = d.stock;
      $('[data-close]', root).addEventListener('click', closeModal);
      $('#dsGo', root).addEventListener('click', async () => {
        const opts = {
          lang: $('#dsLang', root).value,
          precios: $('#dsPrecios', root).value,
          stock: $('#dsStock', root).value,
          cats: $$('#dsCats input:checked', root).map((i) => i.value),
          introEs: $('#dsIntroEs', root).value,
          introCa: $('#dsIntroCa', root).value,
        };
        if (!opts.cats.length) return alert('Selecciona al menos una categoría.');
        a.dossier = { lang: opts.lang, precios: opts.precios, stock: opts.stock, introEs: opts.introEs, introCa: opts.introCa };
        save();
        closeModal();
        const langs = opts.lang === 'ambos' ? ['es', 'ca'] : [opts.lang];
        for (const lang of langs) {
          try {
            await exportarDossier(lang, opts);
          } catch (e) {
            alert('No se ha podido crear el dossier: ' + (e && e.message ? e.message : e));
            break;
          }
        }
      });
    }
  );
}

async function exportarDossier(lang, opts) {
  const html = htmlDossier(lang, opts);
  const fecha = today();
  const nombre = (lang === 'ca' ? `Dossier material LaProductora (CA) ${fecha}.pdf` : `Dossier material LaProductora (ES) ${fecha}.pdf`);
  if (hasApi) {
    toast(lang === 'ca' ? 'Preparant el dossier…' : 'Preparando el dossier…');
    const ok = await window.api.exportPdf(html, nombre);
    if (ok) toast(lang === 'ca' ? 'Dossier en català desat' : 'Dossier en castellano guardado');
  } else {
    imprimirWeb(html);
  }
}

function htmlDossier(lang, opts) {
  const T = DOSSIER_TXT[lang];
  const a = DB.ajustes;
  const intro = lang === 'ca' ? opts.introCa : opts.introEs;
  const mes = new Date().toLocaleDateString(T.locale, { month: 'long', year: 'numeric' });
  const cats = DB.categorias.filter((c) => opts.cats.includes(c) && DB.materiales.some((m) => m.categoria === c));
  const contacto = [a.telefono, a.email, a.web, a.direccion].filter(Boolean);
  const eurL = (n) => new Intl.NumberFormat(T.locale, { style: 'currency', currency: 'EUR', useGrouping: 'always' }).format(n || 0);

  const tarjeta = (m) => {
    let precio = '';
    if (opts.precios !== 'no') {
      const partes = [];
      if (m.precioDia) partes.push(`<strong>${eurL(m.precioDia)}</strong><span>/${T.dia}</span>`);
      if (opts.precios === 'ambos' && m.precioHora) partes.push(`<strong>${eurL(m.precioHora)}</strong><span>/${T.hora}</span>`);
      precio = partes.length ? `<div class="precio">${partes.join('<i>·</i>')}</div>` : '';
    }
    return `<div class="card">
      <div class="foto">${m.foto ? `<img src="${m.foto}" alt="" />` : `<span class="ico">${catIcon(m.categoria)}</span>`}</div>
      <div class="info">
        <div class="nom">${esc(m.nombre)}</div>
        ${m.marca && !m.nombre.toLowerCase().includes(m.marca.toLowerCase()) ? `<div class="marca">${esc(m.marca)}</div>` : ''}
        ${opts.stock === 'si' && m.stock ? `<div class="marca">${T.unidades(num(m.stock))}</div>` : ''}
        ${precio}
      </div>
    </div>`;
  };

  const secciones = cats
    .map((c, i) => {
      const items = DB.materiales.filter((m) => m.categoria === c).sort((x, y) => x.nombre.localeCompare(y.nombre));
      return `<section class="cat">
        <div class="cat-head"><span class="num">${String(i + 1).padStart(2, '0')}</span><h2>${esc(catNombre(c, lang))}</h2><span class="cnt">${T.referencias(items.length)}</span></div>
        <div class="grid">${items.map(tarjeta).join('')}</div>
      </section>`;
    })
    .join('');

  const logoFull = window.LOGO_FULL_DATAURL || window.LOGO_DATAURL || '';
  const logo = window.LOGO_DATAURL || '';

  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>${T.titulo}</title>
<style>
  @page { size: A4; margin: 16mm 14mm 16mm; }
  @page :first { margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1d2230; font-size: 11px; }
  .cover { width: 210mm; height: 297mm; background: #161a23; color: #fff; position: relative; overflow: hidden; page-break-after: always; }
  .cover .circle { position: absolute; right: -70mm; top: -60mm; width: 200mm; height: 200mm; border-radius: 50%; background: #edc238; opacity: .08; }
  .cover .circle2 { position: absolute; left: -50mm; bottom: -80mm; width: 160mm; height: 160mm; border-radius: 50%; border: 2px solid rgba(237,194,56,.25); }
  .cover .inner { position: absolute; left: 22mm; right: 22mm; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; }
  .cover .wordmark { width: 150mm; margin-bottom: 26mm; }
  .cover .bar { width: 26mm; height: 3px; background: #edc238; margin-bottom: 8mm; }
  .cover h1 { font-size: 40px; margin: 0 0 4mm; letter-spacing: -.01em; }
  .cover .sub { font-size: 16px; color: #c7cbd6; margin-bottom: 14mm; }
  .cover .intro { font-size: 12.5px; line-height: 1.65; color: #dfe2e8; max-width: 140mm; }
  .cover .foot { position: absolute; left: 22mm; right: 22mm; bottom: 18mm; display: flex; justify-content: space-between; align-items: flex-end; font-size: 11px; color: #a7adbb; }
  .cover .foot b { color: #edc238; font-weight: 700; }
  .cover .foot .c div { margin-top: 2px; }

  .top { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #edc238; padding-bottom: 8px; margin-bottom: 14px; }
  .top img { height: 30px; }
  .top .t { font-size: 10px; text-transform: uppercase; letter-spacing: .12em; color: #6b7385; }
  .toc { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; margin: 4px 0 20px; }
  .toc div { display: flex; justify-content: space-between; border-bottom: 1px dotted #c4c9d4; padding: 5px 0; font-size: 12px; }
  .toc .n { color: #b8901a; font-weight: 800; margin-right: 8px; }
  .cat { margin-bottom: 18px; }
  .cat-head { display: flex; align-items: baseline; gap: 10px; margin: 8px 0 10px; break-after: avoid; page-break-after: avoid; }
  .cat-head .num { font-size: 22px; font-weight: 800; color: #edc238; }
  .cat-head h2 { font-size: 20px; margin: 0; flex: 1; }
  .cat-head .cnt { color: #6b7385; font-size: 11px; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .card { border: 1px solid #e3e6ec; border-radius: 10px; overflow: hidden; break-inside: avoid; page-break-inside: avoid; background: #fff; }
  .card .foto { height: 34mm; background: #fff; display: flex; align-items: center; justify-content: center; border-bottom: 1px solid #eef0f4; padding: 3mm; }
  .card .foto img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .card .ico { font-size: 34px; opacity: .5; }
  .card .info { padding: 8px 10px 10px; }
  .card .nom { font-weight: 700; font-size: 11.5px; line-height: 1.3; }
  .card .marca { color: #6b7385; font-size: 10px; margin-top: 2px; }
  .card .precio { margin-top: 6px; display: inline-block; background: #fff4cc; border-radius: 6px; padding: 3px 8px; font-size: 10.5px; }
  .card .precio strong { font-size: 12px; }
  .card .precio span { color: #6b7385; }
  .card .precio i { color: #b8901a; margin: 0 5px; font-style: normal; }
  .nota { margin-top: 14px; font-size: 10px; color: #6b7385; }
  .cierre { margin-top: 18px; background: #161a23; color: #fff; border-radius: 12px; padding: 16px 20px; display: flex; align-items: center; gap: 18px; break-inside: avoid; }
  .cierre img { width: 54px; height: 54px; }
  .cierre .h { font-size: 16px; font-weight: 800; color: #edc238; margin-bottom: 4px; }
  .cierre .d { color: #dfe2e8; font-size: 11px; line-height: 1.6; }
</style></head><body>
  <div class="cover">
    <div class="circle"></div><div class="circle2"></div>
    <div class="inner">
      ${logoFull ? `<img class="wordmark" src="${logoFull}" alt="" />` : ''}
      <div class="bar"></div>
      <h1>${T.titulo}</h1>
      <div class="sub">${T.subtitulo}</div>
      ${intro ? `<div class="intro">${esc(intro)}</div>` : ''}
    </div>
    <div class="foot">
      <div>${T.actualizado}: <b>${esc(mes)}</b></div>
      <div class="c" style="text-align:right">${[esc(a.empresa || 'LaProductora'), ...contacto.map(esc)].map((x) => `<div>${x}</div>`).join('')}</div>
    </div>
  </div>

  <div class="top">${logo ? `<img src="${logo}" alt="" />` : ''}<span class="t">${T.titulo} · ${esc(mes)}</span></div>
  <div class="toc">${cats
    .map((c, i) => `<div><span><span class="n">${String(i + 1).padStart(2, '0')}</span>${esc(catNombre(c, lang))}</span><span>${DB.materiales.filter((m) => m.categoria === c).length}</span></div>`)
    .join('')}</div>
  ${secciones}
  ${opts.precios !== 'no' ? `<div class="nota">* ${T.sinIva}</div>` : ''}
  <div class="cierre">${logo ? `<img src="${logo}" alt="" />` : ''}<div><div class="h">${T.pideP}</div>
    <div class="d">${[esc(a.empresa || 'LaProductora'), ...contacto.map(esc)].join(' · ')}</div></div></div>
</body></html>`;
}

$('#btnDossier').addEventListener('click', () => {
  if (!DB.materiales.length) return alert('Añade primero material al inventario.');
  openDossierModal();
});

// =========================================================
// AJUSTES
// =========================================================
async function renderCompartir() {
  const box = $('#compartirEstado');
  if (!hasApi) {
    box.innerHTML = '<p class="muted">Disponible en la app de escritorio.</p>';
    return;
  }
  const info = await window.api.shareInfo();
  $('#btnShareAbrir').classList.toggle('hidden', !info.carpeta);
  $('#btnShareOff').classList.toggle('hidden', !info.carpeta);
  $('#btnShareElegir').textContent = info.carpeta ? '📁 Cambiar carpeta…' : '📁 Elegir carpeta compartida…';
  box.innerHTML = info.carpeta
    ? `<div class="banner" style="background:var(--good-bg);border-color:#b9e6c9"><span>✅ <strong>Compartiendo datos</strong> en: <code>${esc(info.carpeta)}</code></span></div>`
    : `<div class="banner"><span>💻 Ahora los datos se guardan <strong>solo en este ordenador</strong>.</span></div>`;
}

function preguntarModoCarpeta(carpeta) {
  return new Promise((resolve) => {
    openModal(
      `<h2>Esta carpeta ya tiene datos de LaProductora</h2>
      <p>En <code>${esc(carpeta)}</code> ya hay material y presupuestos guardados (seguramente desde otro ordenador). ¿Qué quieres hacer?</p>
      <div class="modal-foot" style="flex-wrap:wrap">
        <button class="btn" data-r="">Cancelar</button>
        <button class="btn danger" data-r="subir">Reemplazarlos por los de este ordenador</button>
        <button class="btn primary" data-r="usar">Usar los datos de la carpeta</button>
      </div>`,
      (root) =>
        $$('[data-r]', root).forEach((b) =>
          b.addEventListener('click', () => {
            closeModal();
            resolve(b.dataset.r || null);
          })
        )
    );
  });
}

// =========================================================
// CALENDARIO (trabajos en amarillo de la hoja de planificación)
// =========================================================
const MESES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const pad2 = (n) => String(n).padStart(2, '0');
const isoDe = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const hoyISO = () => isoDe(new Date());
const fechaLarga = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const f = new Date(y, m - 1, d);
  return `${DIAS_ES[f.getDay()]} ${d} de ${MESES_ES[m - 1]}`;
};
let calMes = null; // 'YYYY-MM'
let calDia = null; // 'YYYY-MM-DD'
let calBuscando = false;
let calError = '';
const eventosCal = () => (DB.ajustes.calendario && DB.ajustes.calendario.eventos) || [];
function claseTipo(t) {
  t = String(t || '').toUpperCase();
  if (/BOLO/.test(t)) return 'bolo';
  if (/ESPOT|SPOT|CÀPSULA|CAPSULA/.test(t)) return 'espot';
  if (/PODCAST/.test(t)) return 'podcast';
  if (/DIRECTE|DIRECTO/.test(t)) return 'directe';
  if (/REPORTATGE|DOCUMENTAL|ESPECIAL/.test(t)) return 'repor';
  return 'otro';
}
const TIPOS_LEYENDA = [['bolo', 'Bolo'], ['espot', 'Espot / càpsula'], ['podcast', 'Podcast'], ['directe', 'Directe'], ['repor', 'Reportatge / documental'], ['otro', 'Otros']];
// Texto con enlaces que se pueden pulsar
const conEnlaces = (t) => esc(t).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="#" data-url="${u}">${u.length > 45 ? u.slice(0, 42) + '…' : u}</a>`);
function abrirUrl(url) {
  if (!/^https:\/\//i.test(url)) return;
  if (hasApi) window.api.openExternal(url);
  else window.open(url, '_blank', 'noopener');
}
function urlMapa(ev) {
  if (ev.enlace && /maps|goo\.gl/i.test(ev.enlace)) return ev.enlace;
  const lugar = [String(ev.observaciones || '').split('\n')[0].replace(/https?:\/\/\S+/g, ''), ev.poblacion].filter(Boolean).join(', ');
  return lugar ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lugar) : '';
}

// Descarga la hoja (solo en el ordenador) y guarda los trabajos: se comparten con todos por la nube
async function sincronizarCalendario(manual) {
  if (!hasApi || !window.api.leerCalendario) {
    if (manual) toast('📅 El calendario se actualiza solo cada 15 minutos con la hoja, aunque no haya ningún ordenador encendido.');
    return;
  }
  const enlace = DB.ajustes.calendarioEnlace;
  if (!enlace) {
    if (manual) {
      toast('Pon el enlace de la hoja en Ajustes → Calendario de trabajos');
      showView('ajustes');
      $('#calEnlace').focus();
    }
    return;
  }
  if (calBuscando) return;
  calBuscando = true;
  calError = '';
  if (currentView === 'calendario') renderCalendario();
  try {
    const r = await window.api.leerCalendario(enlace);
    if (JSON.stringify(r.eventos) !== JSON.stringify(eventosCal())) {
      DB.ajustes.calendario = { eventos: r.eventos, hoja: r.hoja, actualizado: new Date().toISOString() };
      save();
    }
    localStorage.setItem('lp-cal-comprobado', String(Date.now()));
    if (manual) toast(`📅 Calendario al día: ${r.eventos.length} trabajos en amarillo`);
  } catch (e) {
    calError = String((e && e.message) || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
    if (manual) toast('No se ha podido leer la hoja: ' + calError);
  } finally {
    calBuscando = false;
    if (currentView === 'calendario') renderCalendario();
    if (currentView === 'ajustes') pintarEstadoCalendario();
  }
}
function pintarEstadoCalendario() {
  const el = $('#calEstadoAjustes');
  if (!el) return;
  const c = DB.ajustes.calendario;
  el.innerHTML = calBuscando
    ? '⏳ Leyendo la hoja…'
    : calError
    ? `<span style="color:var(--bad)">⚠️ ${esc(calError)}</span>`
    : c && c.actualizado
    ? `✅ ${eventosCal().length} trabajos · último cambio ${new Date(c.actualizado).toLocaleString('es-ES')}`
    : DB.ajustes.calendarioEnlace
    ? 'Aún no se ha leído la hoja.'
    : '';
}

function tarjetaEvento(ev, conFecha) {
  const mapa = urlMapa(ev);
  const fila = (ico, et, v) => (v ? `<div class="ev-fila"><span>${ico} ${et}</span><div>${conEnlaces(v)}</div></div>` : '');
  return `<div class="ev ev-${claseTipo(ev.tipo)}">
    <div class="ev-top"><span class="ev-tipo">${esc(ev.tipo)}</span>${ev.hora ? `<span class="ev-hora">🕒 ${esc(ev.hora)}</span>` : ''}${conFecha ? `<span class="ev-fecha">${fechaLarga(ev.fecha)}</span>` : ''}</div>
    <div class="ev-nombre">${esc(ev.nombre || '(sin nombre)')}</div>
    ${fila('📍', 'Lugar', [ev.poblacion].filter(Boolean).join(''))}
    ${fila('👤', 'Responsable', ev.responsable)}
    ${fila('🎥', 'Equipo', ev.equipo)}
    ${fila('🎒', 'Material', ev.material)}
    ${fila('📝', 'Observaciones', ev.observaciones)}
    <div class="ev-acciones">
      ${mapa ? `<button class="btn small" data-url="${esc(mapa)}">🗺️ Cómo llegar</button>` : ''}
      <button class="btn small" data-ev-pres="${esc(ev.id)}">🧾 Crear presupuesto</button>
    </div>
  </div>`;
}

function renderCalendario() {
  const hoy = hoyISO();
  if (!calMes) calMes = hoy.slice(0, 7);
  if (!calDia) calDia = hoy;
  const evs = eventosCal();
  const porDia = {};
  evs.forEach((e) => (porDia[e.fecha] = porDia[e.fecha] || []).push(e));

  // Aviso / estado
  const c = DB.ajustes.calendario;
  let aviso = '';
  if (!DB.ajustes.calendarioEnlace && !evs.length)
    aviso = `<div class="banner">📅 Para ver los bolos, pon el enlace de vuestra hoja de planificación en <a href="#" data-ir-ajustes>Ajustes → Calendario de trabajos</a>.</div>`;
  else if (calError) aviso = `<div class="banner" style="color:var(--bad)">⚠️ ${esc(calError)}</div>`;
  else if (calBuscando) aviso = `<div class="muted cal-estado">⏳ Leyendo la hoja…</div>`;
  else if (c && c.actualizado) aviso = `<div class="muted cal-estado">${evs.length} trabajos · hoja actualizada el ${new Date(c.actualizado).toLocaleString('es-ES')}</div>`;
  $('#calAviso').innerHTML = aviso;
  $('#calSync').classList.toggle('hidden', !hasApi);

  // Mes
  const [y, m] = calMes.split('-').map(Number);
  $('#calTitulo').textContent = `${MESES_ES[m - 1][0].toUpperCase() + MESES_ES[m - 1].slice(1)} ${y}`;
  const primero = new Date(y, m - 1, 1);
  const inicio = new Date(y, m - 1, 1 - ((primero.getDay() + 6) % 7)); // lunes
  let h = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<div class="cal-dow">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
    if (i === 35 && d.getMonth() !== m - 1) break;
    const iso = isoDe(d);
    const lista = porDia[iso] || [];
    const cls = ['cal-dia', d.getMonth() !== m - 1 ? 'fuera' : '', iso === hoy ? 'hoy' : '', iso === calDia ? 'sel' : '', lista.length ? 'con' : ''].join(' ');
    h += `<button class="${cls}" data-dia="${iso}"><span class="num">${d.getDate()}</span>
      ${lista
        .slice(0, 3)
        .map((e) => `<span class="cal-chip ev-${claseTipo(e.tipo)}" title="${esc(e.tipo + ' · ' + e.nombre)}">${esc(e.tipo)}${e.poblacion ? ' · ' + esc(e.poblacion) : ''}</span>`)
        .join('')}${lista.length > 3 ? `<span class="cal-mas">+${lista.length - 3}</span>` : ''}</button>`;
  }
  $('#calGrid').innerHTML = h;
  $('#calLeyenda').innerHTML = TIPOS_LEYENDA.map(([k, t]) => `<span><i class="ev-${k}"></i>${t}</span>`).join('');

  // Detalle del día + próximos
  const delDia = porDia[calDia] || [];
  const proximos = evs.filter((e) => e.fecha > calDia).slice(0, 8);
  $('#calDetalle').innerHTML = `
    <div class="panel"><h2>${calDia === hoy ? 'Hoy, ' : ''}${fechaLarga(calDia)}</h2>
      ${delDia.length ? delDia.map((e) => tarjetaEvento(e)).join('') : '<p class="muted">No hay trabajos en amarillo este día.</p>'}
    </div>
    <div class="panel"><h2>Próximos trabajos</h2>
      ${proximos.length ? proximos.map((e) => tarjetaEvento(e, true)).join('') : '<p class="muted">No hay más trabajos programados.</p>'}
    </div>`;
}

$('#calGrid').addEventListener('click', (e) => {
  const b = e.target.closest('[data-dia]');
  if (!b) return;
  calDia = b.dataset.dia;
  if (calDia.slice(0, 7) !== calMes) calMes = calDia.slice(0, 7);
  renderCalendario();
  if (window.innerWidth < 1100) $('#calDetalle').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
const moverMes = (n) => {
  const [y, m] = calMes.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  calMes = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  renderCalendario();
};
$('#calPrev').addEventListener('click', () => moverMes(-1));
$('#calNext').addEventListener('click', () => moverMes(1));
$('#calHoy').addEventListener('click', () => {
  calDia = hoyISO();
  calMes = calDia.slice(0, 7);
  renderCalendario();
});
$('#calSync').addEventListener('click', () => sincronizarCalendario(true));
$('#view-calendario').addEventListener('click', (e) => {
  const u = e.target.closest('[data-url]');
  if (u) {
    e.preventDefault();
    abrirUrl(u.dataset.url);
    return;
  }
  if (e.target.closest('[data-ir-ajustes]')) {
    e.preventDefault();
    showView('ajustes');
    $('#calEnlace').focus();
    return;
  }
  const p = e.target.closest('[data-ev-pres]');
  if (p) {
    const ev = eventosCal().find((x) => x.id === p.dataset.evPres);
    if (!ev) return;
    const pres = nuevoPresupuesto();
    Object.assign(pres, {
      evento: [ev.tipo, ev.nombre].filter(Boolean).join(' · '),
      lugar: [ev.poblacion, String(ev.observaciones || '').split('\n')[0].replace(/https?:\/\/\S+/g, '').trim()].filter(Boolean).join(' — '),
      fechaInicio: ev.fecha,
      fechaFin: ev.fecha,
    });
    save();
    editingId = pres.id;
    showView('presupuestos');
    toast('Presupuesto creado con los datos del trabajo');
  }
});
$('#calEnlace').addEventListener('change', () => {
  calError = '';
  sincronizarCalendario(true);
});
// Los ordenadores leen la hoja al abrir la app y cada 20 minutos
setTimeout(() => sincronizarCalendario(), 8000);
setInterval(() => sincronizarCalendario(), 20 * 60 * 1000);

// =========================================================
// AVISOS DEL DÍA ANTES (ordenador y móvil)
// - El ordenador muestra una notificación de Windows y envía el aviso a los móviles.
// - Cada móvil activa los avisos en Ajustes (queda guardado en la nube).
// =========================================================
const mananaISO = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return isoDe(d);
};
const horaDe = (v, def) => {
  const h = parseInt(v, 10);
  return h >= -1 && h <= 23 ? h : def;
};
const horaAviso = () => horaDe(DB.ajustes.avisoHora, 9); // el día antes
const horaAvisoHoy = () => horaDe(DB.ajustes.avisoHoraHoy, 8); // el mismo día (-1 = no avisar)
function textoAviso(ev, cuando = 'Mañana') {
  const titulo = (`📅 ${cuando}: ` + [ev.tipo || 'Trabajo', ev.nombre].filter(Boolean).join(' · ')).slice(0, 120);
  const cuerpo = [ev.hora && '🕒 ' + ev.hora, ev.poblacion && '📍 ' + ev.poblacion, ev.responsable && '👤 ' + ev.responsable, ev.equipo && '🎥 ' + ev.equipo]
    .filter(Boolean)
    .join('\n')
    .slice(0, 300);
  return { titulo, cuerpo: cuerpo || 'Mira el calendario de LaProductora', dia: ev.fecha, tag: 'lp-' + ev.id + (cuando === 'Hoy' ? '-hoy' : '') };
}
const avisosDelDia = (dia, cuando) => eventosCal().filter((e) => e.fecha === dia).map((e) => textoAviso(e, cuando));
const avisosDeManana = () => avisosDelDia(mananaISO(), 'Mañana');
const avisoLocalActivo = () => localStorage.getItem('lp-aviso-local') !== '0';

// Ordenador: se comprueba cada 5 minutos. Dos avisos: el mismo día por la mañana y el día antes.
async function comprobarAvisos() {
  if (!hasApi || !window.api.avisoLocal) return;
  try {
    if (modoNube && !Cloud.avisos().vapid) await Cloud.guardarClaves(await window.api.pushClaves());
    const tandas = [
      { dia: hoyISO(), hora: horaAvisoHoy(), cuando: 'Hoy', campo: 'enviadoHoy', local: 'lp-aviso-hoy-hecho' },
      { dia: mananaISO(), hora: horaAviso(), cuando: 'Mañana', campo: 'enviado', local: 'lp-aviso-hecho' },
    ];
    for (const tn of tandas) {
      if (tn.hora < 0 || new Date().getHours() < tn.hora) continue;
      const avisos = avisosDelDia(tn.dia, tn.cuando);
      if (!avisos.length) continue;
      if (avisoLocalActivo() && localStorage.getItem(tn.local) !== tn.dia) {
        localStorage.setItem(tn.local, tn.dia);
        if (avisos.length <= 3) for (const a of avisos) await window.api.avisoLocal(a.titulo, a.cuerpo, tn.dia);
        else await window.api.avisoLocal(`📅 ${tn.cuando} hay ${avisos.length} trabajos`, avisos.map((a) => a.titulo.replace(`📅 ${tn.cuando}: `, '')).join('\n'), tn.dia);
      }
      if (modoNube) await enviarAvisosMoviles(avisos, tn.dia, false, tn.campo);
    }
  } catch (e) {
    console.warn('Avisos', e);
  }
}
async function enviarAvisosMoviles(avisos, dia, prueba, campo = 'enviado') {
  const av = Cloud.avisos();
  const subs = av.subs || {};
  if (!av.vapid || !Object.keys(subs).length) return { enviados: 0, moviles: 0, errores: [] };
  // Solo un ordenador lo envía (si hay varios abiertos, el primero)
  if (!prueba && !(await Cloud.reservarEnvio(dia, campo))) return null;
  const r = await window.api.pushEnviar(subs, av.vapid, avisos);
  if (r.caducadas.length) await Cloud.quitarSuscripciones(r.caducadas).catch(() => {});
  return { ...r, moviles: Object.keys(subs).length - r.caducadas.length };
}
if (hasApi && window.api.onAvisoAbrir) window.api.onAvisoAbrir((dia) => abrirDiaCalendario(dia));
setTimeout(comprobarAvisos, 15000);
setInterval(comprobarAvisos, 5 * 60 * 1000);

function abrirDiaCalendario(dia) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dia || '')) {
    calDia = dia;
    calMes = dia.slice(0, 7);
  }
  showView('calendario');
}
// Al abrir la app desde un aviso del móvil
{
  const m = /^#calendario(?:=(\d{4}-\d{2}-\d{2}))?$/.exec(location.hash);
  if (m) {
    abrirDiaCalendario(m[1]);
    history.replaceState(null, '', location.pathname + location.search);
  }
  if ('serviceWorker' in navigator)
    navigator.serviceWorker.addEventListener('message', (e) => e.data && 'abrirDia' in e.data && abrirDiaCalendario(e.data.abrirDia));
}

// ---- Móvil: activar los avisos ----
const esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const esAppInstalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushPosible = () => !hasApi && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext;
function nombreDispositivo() {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Móvil Android' : 'Tablet Android';
  if (/Windows/.test(ua)) return 'Navegador (Windows)';
  if (/Mac/.test(ua)) return 'Navegador (Mac)';
  return 'Navegador';
}
const b64aBytes = (b64) => {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};
async function idDeSuscripcion(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return 's' + Array.from(new Uint8Array(h).slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('');
}
const movilConAvisos = () => localStorage.getItem('lp-push-on') === '1' && 'Notification' in window && Notification.permission === 'granted';

// Suscribe este móvil (o comprueba que sigue suscrito con la clave actual)
async function suscribirMovil() {
  const vapid = Cloud.avisos().vapid;
  if (!vapid) throw new Error('Abre primero LaProductora en el ordenador de la oficina para preparar los avisos.');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options && sub.options.applicationServerKey) {
    const actual = new Uint8Array(sub.options.applicationServerKey);
    const nueva = b64aBytes(vapid.publicKey);
    if (actual.length !== nueva.length || actual.some((b, i) => b !== nueva[i])) {
      await sub.unsubscribe().catch(() => {});
      sub = null;
    }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aBytes(vapid.publicKey) });
  const j = sub.toJSON();
  const id = await idDeSuscripcion(j.endpoint);
  localStorage.setItem('lp-push-id', id);
  localStorage.setItem('lp-push-on', '1');
  const guardada = (Cloud.avisos().subs || {})[id];
  if (!guardada || guardada.endpoint !== j.endpoint || JSON.stringify(guardada.keys) !== JSON.stringify(j.keys))
    await Cloud.guardarSuscripcion(id, { endpoint: j.endpoint, keys: j.keys, quien: Cloud.email(), dispositivo: nombreDispositivo(), alta: new Date().toISOString() });
}
async function activarAvisosMovil() {
  if (!pushPosible()) {
    alert(
      esIOS && !esAppInstalada()
        ? 'En el iPhone los avisos solo funcionan con la app instalada:\n\n1. Abre esta página en Safari.\n2. Toca Compartir (□↑) → «Añadir a pantalla de inicio».\n3. Abre LaProductora desde el icono y vuelve aquí.'
        : 'Este navegador no permite avisos. En Android usa Chrome; en iPhone, la app instalada desde Safari.'
    );
    return;
  }
  if (!Cloud.avisos().vapid) return alert('Primero hay que abrir LaProductora en el ordenador de la oficina (con la versión nueva) para preparar los avisos. Después vuelve a intentarlo.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return alert('Las notificaciones están bloqueadas. Actívalas para LaProductora en los ajustes del móvil y vuelve a intentarlo.');
  try {
    await suscribirMovil();
    toast('🔔 Avisos activados en este móvil');
    const reg = await navigator.serviceWorker.ready;
    reg.showNotification('🔔 Avisos activados', { body: 'Te avisaremos el día antes de cada trabajo del calendario.', icon: 'icons/icon-192.png' }).catch(() => {});
  } catch (e) {
    alert('No se han podido activar los avisos: ' + (e.message || e));
  }
  renderAvisos();
}
async function desactivarAvisosMovil() {
  localStorage.setItem('lp-push-on', '0');
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) await sub.unsubscribe();
    const id = localStorage.getItem('lp-push-id');
    if (id) await Cloud.quitarSuscripciones([id]);
  } catch (_) {}
  toast('Avisos desactivados en este móvil');
  renderAvisos();
}
// Al abrir la app en el móvil: si tenía los avisos, comprobar que siguen bien guardados
let revisandoMovil = false;
async function revisarSuscripcionMovil() {
  if (!modoNube || !pushPosible() || !movilConAvisos() || revisandoMovil) return;
  revisandoMovil = true;
  try {
    await suscribirMovil();
  } catch (e) {
    console.warn('Avisos', e);
  } finally {
    revisandoMovil = false;
  }
}

// ---- Avisos sin ordenador: los envía GitHub cada hora con una cuenta propia de avisos ----
const URL_SECRETO_GITHUB = 'https://github.com/josepmartinez05-web/laproductora/settings/secrets/actions/new';
const dominioAvisos = () => (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.authDomain) || 'laproductora.app';
const esCuentaAvisos = (em) => /^avisos\d*@/.test(em || '') && String(em).endsWith('@' + dominioAvisos());
function htmlServidorAvisos() {
  const sv = Cloud.avisos().servidor;
  const hayCuenta = ((miembros && miembros.emails) || []).some(esCuentaAvisos);
  let h = '<div class="section-title" style="margin-top:16px">☁️ Avisos aunque el ordenador esté apagado</div>';
  if (sv && sv.revisado) {
    const hace = (Date.now() - new Date(sv.revisado).getTime()) / 3600000;
    const cuando = new Date(sv.revisado).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    h +=
      hace < 3
        ? `<div class="banner" style="background:var(--good-bg);border-color:#b9e6c9"><span>✅ Funcionando: GitHub revisa cada 15 minutos el calendario y envía los avisos aunque no haya ningún ordenador encendido.<br/><span class="muted">Última revisión: ${esc(cuando)} · ${esc(sv.resultado || '')}</span></span></div>`
        : `<div class="banner"><span>⚠️ GitHub no revisa los avisos desde el ${esc(cuando)}. Comprueba el secreto <b>AVISOS_CLAVE</b> en GitHub.</span></div>`;
  } else if (hayCuenta) {
    h += `<p class="muted">Cuenta de avisos creada. Falta guardar su clave en GitHub como secreto <b>AVISOS_CLAVE</b>. En cuanto esté, aquí aparecerá «✅ Funcionando» (tarda unos minutos).</p>`;
  } else {
    h += '<p class="muted">Ahora los avisos al móvil los envía este ordenador cuando está encendido. Para que lleguen siempre, aunque esté apagado, prepáralos una vez:</p>';
  }
  if (soyAdmin && !(sv && sv.revisado && (Date.now() - new Date(sv.revisado).getTime()) / 3600000 < 3))
    h += `<button class="btn ${hayCuenta ? '' : 'primary'} small" id="avisoServidor">${hayCuenta ? '🔑 Generar otra clave para GitHub' : '☁️ Activar avisos sin ordenador'}</button>`;
  else if (!soyAdmin && !(sv && sv.revisado)) h += '<p class="muted">Lo tiene que activar un administrador.</p>';
  return h;
}
async function activarServidorAvisos() {
  const pw = Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 56]).join('');
  let correo = null;
  try {
    for (let n = 1; n <= 9 && !correo; n++) {
      const em = `avisos${n === 1 ? '' : n}@${dominioAvisos()}`;
      if (((miembros && miembros.emails) || []).includes(em)) {
        await Cloud.quitarMiembro(em); // clave antigua perdida: se cambia por una cuenta nueva
        continue;
      }
      const r = await Cloud.crearUsuario(em, pw);
      if (r.yaExistia) await Cloud.quitarMiembro(em);
      else correo = em;
    }
  } catch (e) {
    return alert('No se ha podido preparar: ' + Cloud.mensajeError(e));
  }
  if (!correo) return alert('No se ha podido crear la cuenta de avisos.');
  const clave = correo + ' ' + pw;
  openModal(
    `<h2>☁️ Último paso: guardar la clave en GitHub</h2>
    <p>Así GitHub podrá enviar los avisos cada día a la hora elegida, aunque no haya ningún ordenador encendido.</p>
    <ol class="pasos">
      <li>Pulsa <b>Copiar la clave</b>.</li>
      <li>Pulsa <b>Abrir GitHub</b> (entra con tu cuenta de GitHub si te lo pide).</li>
      <li>En <b>Name</b> escribe: <code>AVISOS_CLAVE</code></li>
      <li>En <b>Secret</b> pega la clave (Ctrl+V).</li>
      <li>Pulsa el botón verde <b>Add secret</b>.</li>
    </ol>
    <label>Clave<input id="claveAvisos" readonly value="${esc(clave)}" /></label>
    <p class="muted" style="font-size:12px">Esta clave solo se muestra ahora. Si la pierdes, vuelve aquí y genera otra.</p>
    <div class="modal-foot">
      <button class="btn" id="copiarClave">📋 Copiar la clave</button>
      <button class="btn primary" id="abrirGithub">🌐 Abrir GitHub</button>
      <button class="btn" data-close>Hecho</button>
    </div>`,
    (root) => {
      $('[data-close]', root).addEventListener('click', () => {
        closeModal();
        renderAvisos();
      });
      $('#copiarClave', root).addEventListener('click', async () => {
        const i = $('#claveAvisos', root);
        i.select();
        try {
          await navigator.clipboard.writeText(i.value);
        } catch (_) {
          document.execCommand('copy');
        }
        toast('📋 Clave copiada');
      });
      $('#abrirGithub', root).addEventListener('click', () => abrirUrl(URL_SECRETO_GITHUB));
    }
  );
}

function renderAvisos() {
  const box = $('#avisosEstado');
  if (!box) return;
  if (!modoNube) {
    box.innerHTML = '<p class="muted">Inicia sesión con tu cuenta para usar los avisos.</p>';
    return;
  }
  const av = Cloud.avisos();
  const subs = Object.values(av.subs || {});
  const manana = avisosDeManana();
  const resumenManana = manana.length
    ? `Mañana hay <b>${manana.length}</b> trabajo${manana.length === 1 ? '' : 's'}: el aviso sale hoy a las ${horaAviso()}:00${horaAvisoHoy() >= 0 ? ` y otro mañana a las ${horaAvisoHoy()}:00` : ''}.`
    : 'Mañana no hay nada en el calendario.';
  if (hasApi) {
    box.innerHTML = `
      <label class="check-line"><input type="checkbox" id="avisoLocal" ${avisoLocalActivo() ? 'checked' : ''}/> Mostrar también el aviso en este ordenador</label>
      <p class="muted" style="margin:10px 0 6px">${resumenManana}</p>
      <p style="margin:6px 0"><b>Móviles con los avisos activados: ${subs.length}</b></p>
      ${subs.length ? `<ul class="lista-moviles">${subs.map((s) => `<li>📱 ${esc(s.dispositivo || 'Móvil')} · <span class="muted">${esc(s.quien || '')}</span></li>`).join('')}</ul>` : '<p class="muted">Ninguno todavía. Cada persona lo activa en su móvil: app LaProductora → Ajustes → 🔔 Avisos.</p>'}
      <div class="row-actions"><button class="btn small" id="avisoPrueba" ${subs.length ? '' : 'disabled'}>📨 Enviar un aviso de prueba a los móviles</button>
      <button class="btn small" id="avisoPruebaLocal">🖥️ Probar el aviso en este ordenador</button></div>` + htmlServidorAvisos();
    return;
  }
  const activo = movilConAvisos() && !!(av.subs || {})[localStorage.getItem('lp-push-id')];
  if (!pushPosible()) {
    box.innerHTML =
      esIOS && !esAppInstalada()
        ? `<div class="banner">📲 En el iPhone, los avisos solo llegan si LaProductora está <b>instalada</b>: ábrela en Safari, toca Compartir (□↑) → «Añadir a pantalla de inicio» y ábrela desde el icono.</div>`
        : '<p class="muted">Este navegador no admite avisos.</p>';
    return;
  }
  box.innerHTML = activo
    ? `<div class="banner" style="background:var(--good-bg);border-color:#b9e6c9"><span>✅ Este móvil recibirá un aviso el día antes de cada trabajo${horaAviso() >= 0 ? `, a las ${horaAviso()}:00` : ''}${horaAvisoHoy() >= 0 ? `, y otro el mismo día a las ${horaAvisoHoy()}:00` : ''}.</span></div>
       <div class="row-actions"><button class="btn small" id="avisoProbarMovil">🔔 Probar</button><button class="btn small" id="avisoDesactivar">Desactivar en este móvil</button></div>`
    : `<button class="btn primary" id="avisoActivar">🔔 Activar avisos en este móvil</button>
       <p class="muted" style="margin-top:8px">El móvil te pedirá permiso para mostrar notificaciones: pulsa <b>Permitir</b>.</p>`;
  box.innerHTML += htmlServidorAvisos();
}
$('#panelAvisos').addEventListener('click', async (e) => {
  const id = e.target.closest('button') && e.target.closest('button').id;
  if (id === 'avisoActivar') activarAvisosMovil();
  if (id === 'avisoServidor') activarServidorAvisos();
  if (id === 'avisoDesactivar') desactivarAvisosMovil();
  if (id === 'avisoProbarMovil') {
    const reg = await navigator.serviceWorker.ready;
    reg.showNotification('🔔 Prueba de LaProductora', { body: 'Así te llegarán los avisos del día antes.', icon: 'icons/icon-192.png' }).catch((err) => alert('No se ha podido mostrar el aviso: ' + err.message));
  }
  if (id === 'avisoPruebaLocal') window.api.avisoLocal('🔔 Prueba de LaProductora', 'Así verás los avisos del día antes en este ordenador.', '');
  if (id === 'avisoPrueba') {
    e.target.disabled = true;
    try {
      const r = await enviarAvisosMoviles([{ titulo: '🔔 Prueba de LaProductora', cuerpo: 'Los avisos del día antes funcionan en este móvil.', dia: '', tag: 'lp-prueba' }], '', true);
      if (r.errores && r.errores.length) alert('Algunos avisos no se han podido enviar:\n' + r.errores.slice(0, 3).join('\n'));
      else toast(`📨 Aviso de prueba enviado a ${r.moviles} móvil${r.moviles === 1 ? '' : 'es'}`);
    } catch (err) {
      alert('No se ha podido enviar: ' + (err.message || err));
    } finally {
      renderAvisos();
    }
  }
});
$('#panelAvisos').addEventListener('change', (e) => {
  if (e.target.id === 'avisoLocal') localStorage.setItem('lp-aviso-local', e.target.checked ? '1' : '0');
  if (e.target.id === 'avisoHora' || e.target.id === 'avisoHoraHoy') renderAvisos();
});

function renderAjustes() {
  pintarEstadoCalendario();
  renderAvisos();
  renderCompartir();
  pintarCuenta();
  renderUsuarios();
  $$('[data-set]').forEach((el) => {
    el.value = DB.ajustes[el.dataset.set] ?? '';
  });
  $('#listaCategorias').innerHTML = DB.categorias
    .map((c, i) => `<span class="chip">${esc(c)}<button data-delcat="${i}" title="Eliminar">✕</button></span>`)
    .join('');
  let h = `<thead><tr><th>Puesto</th><th class="num">Tarifa / día (€)</th><th class="num">Tarifa / hora (€)</th><th></th></tr></thead><tbody>`;
  DB.roles.forEach((r, i) => {
    h += `<tr><td><input data-rol="${i}" data-k="nombre" value="${esc(r.nombre)}" /></td>
      <td class="num"><input type="number" min="0" step="0.01" data-rol="${i}" data-k="tarifaDia" value="${esc(r.tarifaDia)}" /></td>
      <td class="num"><input type="number" min="0" step="0.01" data-rol="${i}" data-k="tarifaHora" value="${esc(r.tarifaHora)}" /></td>
      <td class="actions"><button class="icon-btn" data-delrol="${i}">🗑️</button></td></tr>`;
  });
  $('#tablaRoles').innerHTML = h + '</tbody>';
  let hr = `<thead><tr><th>Canal</th><th class="num">Precio por defecto (€)</th><th></th></tr></thead><tbody>`;
  (DB.ajustes.retransmision || []).forEach((r, i) => {
    hr += `<tr><td><input data-ret="${i}" data-k="nombre" value="${esc(r.nombre)}" /></td>
      <td class="num"><input type="number" min="0" step="0.01" data-ret="${i}" data-k="precio" value="${esc(r.precio)}" /></td>
      <td class="actions"><button class="icon-btn" data-delret="${i}">🗑️</button></td></tr>`;
  });
  $('#tablaRetrans').innerHTML = hr + '</tbody>';
}

$('#view-ajustes').addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.set) {
    DB.ajustes[t.dataset.set] = t.type === 'number' ? num(t.value) : t.value;
    save();
  }
  if (t.dataset.ret) {
    DB.ajustes.retransmision[+t.dataset.ret][t.dataset.k] = t.type === 'number' ? num(t.value) : t.value;
    save();
  }
  if (t.dataset.rol) {
    DB.roles[+t.dataset.rol][t.dataset.k] = t.type === 'number' ? num(t.value) : t.value;
    save();
  }
});
$('#view-ajustes').addEventListener('click', (e) => {
  const dc = e.target.closest('[data-delcat]');
  if (dc) {
    const cat = DB.categorias[+dc.dataset.delcat];
    const enUso = DB.materiales.filter((m) => m.categoria === cat).length;
    if (enUso) return alert(`No se puede eliminar "${cat}": hay ${enUso} material(es) en esa categoría.`);
    DB.categorias.splice(+dc.dataset.delcat, 1);
    save();
    renderAjustes();
  }
  const dret = e.target.closest('[data-delret]');
  if (dret) {
    DB.ajustes.retransmision.splice(+dret.dataset.delret, 1);
    save();
    renderAjustes();
  }
  const dr = e.target.closest('[data-delrol]');
  if (dr) {
    DB.roles.splice(+dr.dataset.delrol, 1);
    save();
    renderAjustes();
  }
});
function addCategoria() {
  const v = $('#nuevaCategoria').value.trim();
  if (!v) return;
  if (DB.categorias.includes(v)) return toast('Esa categoría ya existe');
  DB.categorias.push(v);
  $('#nuevaCategoria').value = '';
  save();
  renderAjustes();
}
$('#btnAddCategoria').addEventListener('click', addCategoria);
$('#nuevaCategoria').addEventListener('keydown', (e) => e.key === 'Enter' && addCategoria());
$('#btnAddRetrans').addEventListener('click', () => {
  DB.ajustes.retransmision = DB.ajustes.retransmision || [];
  DB.ajustes.retransmision.push({ nombre: 'Nuevo canal', precio: 0 });
  save();
  renderAjustes();
});
$('#btnAddRol').addEventListener('click', () => {
  DB.roles.push({ id: uid(), nombre: 'Nuevo puesto', tarifaDia: 0, tarifaHora: 0 });
  save();
  renderAjustes();
});

$('#btnShareElegir').addEventListener('click', async () => {
  const r = await window.api.shareElegir();
  if (!r) return;
  let modo = 'subir';
  if (r.existe) {
    modo = await preguntarModoCarpeta(r.carpeta);
    if (!modo) return;
    if (modo === 'subir' && !confirm('Se reemplazarán los datos de la carpeta compartida por los de este ordenador. ¿Seguro?')) return;
  }
  clearTimeout(saveTimer);
  saveTimer = null;
  const d = await window.api.shareActivar(r.carpeta, modo, DB);
  if (d) setDB(d);
  render();
  toast(modo === 'usar' ? 'Ahora usas los datos de la carpeta compartida' : 'Datos copiados a la carpeta compartida');
});
$('#btnShareOff').addEventListener('click', async () => {
  if (!confirm('Este ordenador dejará de compartir datos. Se quedará con una copia de los datos actuales. ¿Continuar?')) return;
  await window.api.shareDesactivar(DB);
  renderAjustes();
  toast('Los datos se guardan solo en este ordenador');
});
$('#btnShareAbrir').addEventListener('click', () => window.api.shareAbrir());

$('#btnExport').addEventListener('click', async () => {
  if (hasApi) {
    if (await window.api.exportBackup(DB)) toast('Copia exportada');
  } else {
    const blob = new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `copia-presupuestos-${today()}.json`;
    a.click();
  }
});
$('#btnImport').addEventListener('click', async () => {
  const apply = (d) => {
    if (!d || !Array.isArray(d.materiales)) return alert('El archivo no es una copia válida.');
    if (!confirm('Esto reemplazará todos tus datos actuales por los de la copia. ¿Continuar?')) return;
    const def = DEFAULT_DATA();
    DB = { ...def, ...d, ajustes: { ...def.ajustes, ...(d.ajustes || {}) } };
    saveNow();
    toast('Copia importada');
    render();
  };
  if (hasApi) {
    try {
      apply(await window.api.importBackup());
    } catch (e) {
      alert('No se pudo leer el archivo.');
    }
  } else {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json';
    inp.onchange = async () => {
      try {
        apply(JSON.parse(await inp.files[0].text()));
      } catch (e) {
        alert('No se pudo leer el archivo.');
      }
    };
    inp.click();
  }
});

// ---------- Actualizaciones ----------
let appVersion = '';
function pintarUpdate(e) {
  e = e || { estado: 'inactivo' };
  const txt = {
    inactivo: `Tienes la versión <strong>${esc(appVersion)}</strong>.`,
    buscando: '🔍 Buscando actualizaciones…',
    'al-dia': `✅ Tienes la última versión (<strong>${esc(appVersion)}</strong>).`,
    descargando: `⬇️ Descargando la versión <strong>${esc(e.version || '')}</strong>… ${e.porcentaje ? e.porcentaje + '%' : ''}`,
    disponible: `🆕 Hay una versión nueva (<strong>${esc(e.version || '')}</strong>). Pulsa “Descargar” para instalarla.`,
    lista: `🆕 La versión <strong>${esc(e.version || '')}</strong> está lista. Reinicia la app para actualizar.`,
    error: `⚠️ No se ha podido comprobar si hay actualizaciones (¿sin internet?). Tienes la versión <strong>${esc(appVersion)}</strong>.`,
  }[e.estado] || '';
  const box = $('#updEstado');
  if (box) box.innerHTML = `<span>${txt}</span>`;
  const btn = $('#btnUpdInstalar');
  if (btn) {
    btn.classList.toggle('hidden', !['lista', 'disponible'].includes(e.estado));
    btn.textContent = e.estado === 'lista' ? 'Reiniciar y actualizar' : 'Descargar';
  }
  const aviso = $('#updAviso');
  aviso.classList.toggle('hidden', !['lista', 'disponible', 'descargando'].includes(e.estado));
  aviso.innerHTML =
    e.estado === 'lista'
      ? '🆕 Actualización lista<br/><button class="btn primary small" id="updAvisoBtn">Reiniciar</button>'
      : e.estado === 'disponible'
      ? '🆕 Nueva versión<br/><button class="btn primary small" id="updAvisoBtn">Descargar</button>'
      : `⬇️ Actualizando… ${e.porcentaje ? e.porcentaje + '%' : ''}`;
}
if (hasApi && window.api.appVersion) {
  window.api.appVersion().then((v) => {
    appVersion = v;
    $('#appVersion').textContent = 'Versión ' + v;
    window.api.updateEstado().then(pintarUpdate);
  });
  window.api.onUpdateEstado(pintarUpdate);
  $('#btnUpdBuscar').addEventListener('click', async () => {
    pintarUpdate({ estado: 'buscando' });
    pintarUpdate(await window.api.updateBuscar());
  });
  $('#btnUpdInstalar').addEventListener('click', () => window.api.updateInstalar());
  $('#updAviso').addEventListener('click', (e) => {
    if (e.target.id === 'updAvisoBtn') window.api.updateInstalar();
  });
}

// =========================================================
// CUENTAS (modo nube)
// =========================================================
let modoNube = false;
let soyAdmin = false;
let miembros = null;

const escribiendo = () => {
  const a = document.activeElement;
  return a && a.matches && a.matches('#main input, #main textarea, #main select');
};
// Cuando otra persona cambia algo: redibujar sin interrumpir lo que estás haciendo
let avisoRemoto = 0;
function alCambioRemoto(tipo, data) {
  if (tipo === 'avisos') {
    if (currentView === 'ajustes') renderAvisos();
    revisarSuscripcionMovil();
    return;
  }
  if (tipo === 'miembros') {
    const yo = Cloud.email();
    if (!data || !(data.emails || []).includes(yo)) {
      sinAcceso(yo);
      return;
    }
    miembros = data;
    soyAdmin = (data.admins || []).includes(yo);
    if (currentView === 'ajustes') {
      renderUsuarios();
      renderAvisos();
    }
    return;
  }
  if (modalAbierto() || saveTimer || escribiendo()) externoPendiente = true;
  else render();
  if (Date.now() - avisoRemoto > 4000) {
    avisoRemoto = Date.now();
    toast('🔄 Datos actualizados por otro usuario');
  }
}
document.addEventListener('focusout', () =>
  setTimeout(() => {
    if (externoPendiente && !modalAbierto() && !saveTimer && !escribiendo()) aplicarExterno();
  }, 300)
);

function pantallaLogin(estado, msg) {
  $('#login').classList.remove('hidden');
  $('#loginCampos').classList.toggle('hidden', estado !== 'form');
  $('#loginCargando').classList.toggle('hidden', estado !== 'cargando');
  $('#loginSinAcceso').classList.toggle('hidden', estado !== 'sinacceso');
  const err = $('#loginError');
  err.classList.toggle('hidden', !msg);
  err.classList.remove('login-ok');
  err.innerHTML = msg || '';
  if (estado === 'form') setTimeout(() => ($('#loginEmail').value ? $('#loginPw') : $('#loginEmail')).focus(), 50);
}
const ocultarLogin = () => $('#login').classList.add('hidden');

async function sinAcceso(correo) {
  modoNube = false;
  Cloud.parar();
  $('#loginSinAccesoEmail').textContent = correo || '';
  pantallaLogin('sinacceso');
}

function pintarCuenta() {
  const box = $('#cuentaBox');
  box.classList.toggle('hidden', !modoNube);
  if (modoNube)
    box.innerHTML = `<span class="nube">☁️ Conectado</span><br/>${esc(Cloud.email())}${soyAdmin ? ' · admin' : ''}<br/><button id="btnLogout">Cerrar sesión</button>`;
  $('#panelUsuarios').classList.toggle('hidden', !modoNube);
  $('#panelCompartir').classList.toggle('hidden', modoNube);
}

// Primera vez con la nube vacía: subir los datos de este ordenador o empezar de cero
function preguntarSubida() {
  const nm = DB.materiales.length;
  const np = DB.presupuestos.length;
  return new Promise((resolve) => {
    openModal(
      `<h2>☁️ La cuenta todavía no tiene datos</h2>
      <p>Este ordenador tiene <strong>${nm}</strong> material${nm === 1 ? '' : 'es'} y <strong>${np}</strong> presupuesto${np === 1 ? '' : 's'}.
      ¿Quieres subirlos a la cuenta para que los vean todos los usuarios?</p>
      <div class="modal-foot">
        <button class="btn" data-r="vacio">Empezar vacío</button>
        <button class="btn primary" data-r="subir">☁️ Subir mis datos</button>
      </div>`,
      (root) =>
        $$('[data-r]', root).forEach((b) =>
          b.addEventListener('click', () => {
            closeModal();
            resolve(b.dataset.r);
          })
        )
    );
  });
}

async function entrarNube() {
  pantallaLogin('cargando');
  try {
    const acc = await Cloud.comprobarAcceso();
    if (!acc.acceso) return sinAcceso(Cloud.email());
    soyAdmin = acc.admin;
    miembros = acc.miembros;
    const datos = await Cloud.cargar();
    if (datos) setDB(datos);
    if (ajustesMigrados) setTimeout(save, 2000);
    else if (soyAdmin) {
      ocultarLogin();
      const r = await preguntarSubida();
      if (r === 'vacio') {
        const def = DEFAULT_DATA();
        def.materiales = [];
        def.ajustes = { ...def.ajustes, ...DB.ajustes };
        DB = def;
      }
      modoNube = true;
      await Cloud.guardar(DB);
      toast(r === 'subir' ? '☁️ Datos subidos a la cuenta' : 'Cuenta preparada');
    } else {
      const def = DEFAULT_DATA();
      def.materiales = [];
      DB = def;
    }
    modoNube = true;
    Cloud.escuchar(() => DB, alCambioRemoto);
    revisarSuscripcionMovil();
    setTimeout(comprobarAvisos, 3000);
    ocultarLogin();
    pintarCuenta();
    render();
  } catch (e) {
    console.error(e);
    modoNube = false;
    pantallaLogin('form', '⚠️ ' + esc(Cloud.mensajeError(e)));
  }
}

async function cerrarSesion() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    await saveNow();
  }
  modoNube = false;
  await Cloud.logout();
}

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#loginBtn');
  btn.disabled = true;
  btn.textContent = 'Entrando…';
  try {
    await Cloud.login($('#loginEmail').value, $('#loginPw').value);
    $('#loginPw').value = '';
  } catch (err) {
    pantallaLogin('form', esc(Cloud.mensajeError(err)));
  } finally {
    btn.disabled = false;
    btn.textContent = 'Entrar';
  }
});
$('#loginOlvido').addEventListener('click', async (e) => {
  e.preventDefault();
  const correo = $('#loginEmail').value.trim();
  if (!correo) return pantallaLogin('form', 'Escribe tu correo y vuelve a pulsar “¿Has olvidado la contraseña?”.');
  try {
    await Cloud.recuperar(correo);
    pantallaLogin('form', `Te hemos enviado un correo a <strong>${esc(correo)}</strong> para crear una contraseña nueva.`);
    $('#loginError').classList.add('login-ok');
  } catch (err) {
    pantallaLogin('form', esc(Cloud.mensajeError(err)));
  }
});
$('#loginSalir').addEventListener('click', () => Cloud.logout());
document.addEventListener('click', (e) => {
  if (e.target.id === 'btnLogout' || e.target.id === 'btnLogout2') {
    if (confirm('¿Cerrar sesión en este ordenador?')) cerrarSesion();
  }
});

// ---- Ajustes: mi cuenta y usuarios ----
function renderUsuarios() {
  if (!modoNube) return;
  $('#miCuenta').innerHTML = `<div class="banner" style="background:var(--good-bg);border-color:#b9e6c9"><span>☁️ Has iniciado sesión como <strong>${esc(Cloud.email())}</strong>${soyAdmin ? ' (administrador)' : ''}. Los datos se guardan en la nube y se comparten con todos los usuarios.</span></div>`;
  $('#adminUsuarios').classList.toggle('hidden', !soyAdmin);
  if (!soyAdmin || !miembros) return;
  const yo = Cloud.email();
  const admins = miembros.admins || [];
  $('#tablaMiembros').innerHTML =
    `<thead><tr><th>Correo</th><th>Rol</th><th></th></tr></thead><tbody>` +
    (miembros.emails || [])
      .map((em) => {
        const esAdm = admins.includes(em);
        if (esCuentaAvisos(em))
          return `<tr><td><strong>🤖 Avisos automáticos</strong> <span class="muted">${esc(em)}</span></td><td><span class="tag">Solo avisos</span></td><td class="actions"><button class="btn small danger" data-quitar="${esc(em)}">Quitar acceso</button></td></tr>`;
        return `<tr><td><strong>${esc(em)}</strong>${em === yo ? ' <span class="muted">(tú)</span>' : ''}</td>
        <td>${esAdm ? '<span class="tag good">Administrador</span>' : '<span class="tag">Usuario</span>'}</td>
        <td class="actions">${
          em === yo
            ? ''
            : `<button class="btn small" data-adm="${esc(em)}" data-si="${esAdm ? '' : '1'}">${esAdm ? 'Quitar admin' : 'Hacer admin'}</button>
               <button class="btn small danger" data-quitar="${esc(em)}">Quitar acceso</button>`
        }</td></tr>`;
      })
      .join('') +
    '</tbody>';
}

$('#tablaMiembros').addEventListener('click', async (e) => {
  const q = e.target.closest('[data-quitar]');
  const a = e.target.closest('[data-adm]');
  try {
    if (q && confirm(`¿Quitar el acceso a ${q.dataset.quitar}? Ya no podrá ver ni editar los datos.`)) {
      await Cloud.quitarMiembro(q.dataset.quitar);
      toast('Acceso quitado');
    }
    if (a) {
      await Cloud.setAdmin(a.dataset.adm, !!a.dataset.si);
      toast('Rol actualizado');
    }
  } catch (err) {
    alert(Cloud.mensajeError(err));
  }
});
$('#btnNuevoUsuario').addEventListener('click', async () => {
  const correo = $('#nuevoEmail').value.trim().toLowerCase();
  const pw = $('#nuevoPw').value;
  if (!/^\S+@\S+\.\S+$/.test(correo)) return alert('Escribe un correo válido.');
  if (pw.length < 6) return alert('La contraseña inicial debe tener al menos 6 caracteres.');
  if (miembros && (miembros.emails || []).includes(correo)) return alert('Ese correo ya tiene acceso.');
  const btn = $('#btnNuevoUsuario');
  btn.disabled = true;
  try {
    const r = await Cloud.crearUsuario(correo, pw);
    $('#nuevoEmail').value = '';
    $('#nuevoPw').value = '';
    alert(
      r.yaExistia
        ? `${correo} ya tenía cuenta: ahora tiene acceso a los datos con su contraseña de siempre.`
        : `Usuario creado.\n\nPásale estos datos:\nCorreo: ${correo}\nContraseña: ${pw}\n\nPuede cambiar la contraseña en Ajustes → Mi cuenta.`
    );
  } catch (err) {
    alert('No se ha podido crear el usuario: ' + Cloud.mensajeError(err));
  } finally {
    btn.disabled = false;
  }
});
$('#btnCambiarPw').addEventListener('click', async () => {
  const act = $('#pwActual').value;
  const nueva = $('#pwNueva').value;
  if (!act || !nueva) return alert('Escribe la contraseña actual y la nueva.');
  try {
    await Cloud.cambiarPassword(act, nueva);
    $('#pwActual').value = '';
    $('#pwNueva').value = '';
    toast('🔑 Contraseña cambiada');
  } catch (err) {
    alert(Cloud.mensajeError(err));
  }
});

// ---------- Arranque ----------
async function arrancar() {
  await loadData(); // datos de este ordenador (sin cuenta, o para subirlos la primera vez)
  if (Cloud.disponible() && Cloud.init()) {
    pantallaLogin('cargando');
    Cloud.onAuth((u) => {
      if (u) entrarNube();
      else {
        modoNube = false;
        pintarCuenta();
        pantallaLogin('form');
      }
    });
  } else render();
}
arrancar();
setTimeout(() => actualizarPreciosCombustible(), 4000);
