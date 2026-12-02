// Búsqueda de fotos de producto en internet (sin claves de API).
// Prueba varios buscadores en orden: Bing Imágenes → DuckDuckGo → Wikimedia Commons.
// Devuelve una lista de { url, thumb, title, source, width, height }.

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const decodeEntities = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

async function getText(fetchFn, url, headers = {}) {
  const res = await fetchFn(url, {
    signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': UA, 'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8', ...headers },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function bing(fetchFn, q) {
  const url =
    'https://www.bing.com/images/search?q=' +
    encodeURIComponent(q) +
    '&form=HDRSC2&first=1&qft=+filterui:photo-photo&adlt=moderate';
  const html = await getText(fetchFn, url, { Cookie: 'SRCHHPGUSR=ADLT=MODERATE' });
  const out = [];
  const re = /class="iusc"[^>]*?\sm="([^"]+)"|\sm="([^"]+)"[^>]*?class="iusc"/g;
  let m;
  while ((m = re.exec(html)) && out.length < 24) {
    try {
      const j = JSON.parse(decodeEntities(m[1] || m[2]));
      if (j.murl) out.push({ url: j.murl, thumb: j.turl || j.murl, title: j.t || '', source: 'Bing' });
    } catch (_) {
      /* entrada no válida */
    }
  }
  return out;
}

async function duck(fetchFn, q) {
  const page = await getText(fetchFn, 'https://duckduckgo.com/?q=' + encodeURIComponent(q) + '&iax=images&ia=images');
  const vqd = (page.match(/vqd=["']?([\d-]+)["']?/) || [])[1];
  if (!vqd) throw new Error('sin token');
  const txt = await getText(
    fetchFn,
    'https://duckduckgo.com/i.js?l=es-es&o=json&q=' + encodeURIComponent(q) + '&vqd=' + vqd + '&f=,,,,,&p=1',
    { Referer: 'https://duckduckgo.com/', Accept: 'application/json' }
  );
  const j = JSON.parse(txt);
  return (j.results || []).slice(0, 24).map((r) => ({
    url: r.image,
    thumb: r.thumbnail || r.image,
    title: r.title || '',
    source: 'DuckDuckGo',
    width: r.width,
    height: r.height,
  }));
}

async function commons(fetchFn, q) {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=12' +
    '&gsrsearch=' + encodeURIComponent('filetype:bitmap ' + q) +
    '&prop=imageinfo&iiprop=url&iiurlwidth=480';
  const j = JSON.parse(await getText(fetchFn, url));
  return Object.values((j.query && j.query.pages) || {})
    .sort((a, b) => a.index - b.index)
    .map((p) => p.imageinfo && p.imageinfo[0])
    .filter(Boolean)
    .map((ii) => ({ url: ii.thumburl || ii.url, thumb: ii.thumburl || ii.url, title: '', source: 'Wikimedia' }));
}

async function buscarImagenes(fetchFn, query) {
  const q = String(query || '').trim();
  if (!q) return { resultados: [], errores: ['búsqueda vacía'] };
  const errores = [];
  for (const [nombre, fn] of [['Bing', bing], ['DuckDuckGo', duck], ['Wikimedia', commons]]) {
    try {
      const r = (await fn(fetchFn, q)).filter((x) => /^https?:\/\//i.test(x.url));
      // quitar duplicados
      const vistos = new Set();
      const unicos = r.filter((x) => (vistos.has(x.url) ? false : vistos.add(x.url)));
      if (unicos.length) return { resultados: unicos, errores };
      errores.push(`${nombre}: sin resultados`);
    } catch (e) {
      errores.push(`${nombre}: ${e.message}`);
    }
  }
  return { resultados: [], errores };
}

// Descarga una imagen y la devuelve como data URL
async function descargarImagen(fetchFn, url, referer) {
  const res = await fetchFn(url, {
    signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': UA, Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8', ...(referer ? { Referer: referer } : {}) },
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  let type = (res.headers.get('content-type') || '').split(';')[0].trim();
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 25 * 1024 * 1024) throw new Error('Imagen demasiado grande');
  if (!type.startsWith('image/')) {
    // algunos servidores no envían el tipo correcto: detectarlo por la cabecera del archivo
    const sig = buf.subarray(0, 12).toString('hex');
    if (sig.startsWith('ffd8')) type = 'image/jpeg';
    else if (sig.startsWith('89504e47')) type = 'image/png';
    else if (sig.startsWith('47494638')) type = 'image/gif';
    else if (sig.startsWith('52494646') && buf.subarray(8, 12).toString() === 'WEBP') type = 'image/webp';
    else throw new Error('El enlace no es una imagen');
  }
  return `data:${type};base64,${buf.toString('base64')}`;
}

module.exports = { buscarImagenes, descargarImagen };
