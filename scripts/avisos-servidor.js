// Avisos del día antes, enviados desde GitHub (sin que haga falta ningún ordenador encendido).
// Lo ejecuta .github/workflows/avisos.yml cada hora. Pasos:
//  1. Entra en Firebase con la cuenta de avisos (AVISOS_EMAIL / AVISOS_PASSWORD).
//  2. Lee la hoja de planificación (el enlace está en Ajustes de la app) y busca los trabajos de mañana.
//  3. A partir de la hora elegida en Ajustes (hora de España), envía el aviso a los móviles, una sola vez al día.
// Con AVISO_PRUEBA=1 envía solo un aviso de prueba.
const path = require('path');
const fs = require('fs');
const webpush = require('web-push');
const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword, connectAuthEmulator } = require('firebase/auth');
const {
  initializeFirestore, connectFirestoreEmulator, doc, getDoc, updateDoc, runTransaction, deleteField, terminate,
} = require('firebase/firestore');
const calendario = require('../calendario');

// Secreto AVISOS_CLAVE de GitHub: «correo contraseña» de la cuenta de avisos (lo da la app en Ajustes → Avisos)
const [ROBOT, PASSWORD] = String(process.env.AVISOS_CLAVE || '').trim().split(/\s+/);
const PRUEBA = process.env.AVISO_PRUEBA === '1';
const ZONA = 'Europe/Madrid';

function configFirebase() {
  if (process.env.LP_EMULADOR) return { apiKey: 'demo-key', authDomain: 'demo-laproductora.firebaseapp.com', projectId: 'demo-laproductora' };
  const window = {};
  new Function('window', fs.readFileSync(path.join(__dirname, '..', 'src', 'firebase-config.js'), 'utf8'))(window);
  return window.FIREBASE_CONFIG;
}

// Fecha y hora en España
function ahoraEspana() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value])
  );
  const hoy = `${p.year}-${p.month}-${p.day}`;
  const d = new Date(hoy + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + 1);
  return { hoy, manana: d.toISOString().slice(0, 10), hora: parseInt(p.hour, 10) };
}

// Mismo texto que los avisos que envía la app (src/app.js → textoAviso)
function textoAviso(ev) {
  const titulo = ('📅 Mañana: ' + [ev.tipo || 'Trabajo', ev.nombre].filter(Boolean).join(' · ')).slice(0, 120);
  const cuerpo = [ev.hora && '🕒 ' + ev.hora, ev.poblacion && '📍 ' + ev.poblacion, ev.responsable && '👤 ' + ev.responsable, ev.equipo && '🎥 ' + ev.equipo]
    .filter(Boolean)
    .join('\n')
    .slice(0, 300);
  return { titulo, cuerpo: cuerpo || 'Mira el calendario de LaProductora', dia: ev.fecha, tag: 'lp-' + ev.id };
}

async function leerHoja(enlace) {
  if (process.env.CAL_XLSX) return calendario.leerEventos(fs.readFileSync(process.env.CAL_XLSX));
  const id = calendario.idHoja(enlace);
  if (!id) throw new Error('El enlace de la hoja no es válido');
  const r = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`, { signal: AbortSignal.timeout(90000) });
  if (!r.ok || /text\/html/i.test(r.headers.get('content-type') || '')) throw new Error('No se puede descargar la hoja (' + r.status + ')');
  return calendario.leerEventos(Buffer.from(await r.arrayBuffer()));
}

async function main() {
  if (!ROBOT || !PASSWORD) {
    console.log('Falta el secreto AVISOS_CLAVE en GitHub: los avisos desde GitHub están desactivados.');
    return;
  }
  const app = initializeApp(configFirebase());
  const auth = getAuth(app);
  const db = initializeFirestore(app, {});
  if (process.env.LP_EMULADOR) {
    const [host, pAuth, pFs] = process.env.LP_EMULADOR.split(':');
    connectAuthEmulator(auth, `http://${host}:${pAuth}`, { disableWarnings: true });
    connectFirestoreEmulator(db, host, Number(pFs));
  }
  await signInWithEmailAndPassword(auth, ROBOT, PASSWORD);
  const ref = doc(db, 'config', 'ajustes');
  try {
    const snap = await getDoc(ref);
    const datos = snap.exists() ? snap.data() : {};
    const aj = datos.ajustes || {};
    const av = datos.avisos || {};
    const subs = av.subs || {};
    const t = ahoraEspana();
    const estado = { revisado: new Date().toISOString(), resultado: '' };
    const terminar = async (msg) => {
      console.log(msg);
      estado.resultado = msg;
      await updateDoc(ref, { 'avisos.servidor': estado });
    };

    // Calendario: se lee la hoja en cada revisión y, si ha cambiado, se guarda para todos (móviles y ordenadores)
    let eventos = null;
    let calMsg = '';
    if (aj.calendarioEnlace) {
      try {
        const r = await leerHoja(aj.calendarioEnlace);
        eventos = r.eventos;
        const antes = (aj.calendario && aj.calendario.eventos) || [];
        if (JSON.stringify(antes) !== JSON.stringify(eventos)) {
          await updateDoc(ref, { 'ajustes.calendario': { eventos, hoja: r.hoja, actualizado: new Date().toISOString() } });
          calMsg = `Calendario actualizado (${eventos.length} trabajos). `;
        } else calMsg = `Calendario al día (${eventos.length} trabajos). `;
      } catch (e) {
        calMsg = 'No se ha podido leer la hoja: ' + e.message + '. ';
      }
    }
    console.log(calMsg);
    const terminarAvisos = terminar;
    const terminarConCal = (msg) => terminarAvisos(calMsg + msg);

    if (!av.vapid) return terminarConCal('Aún no hay claves de avisos: abre una vez la app del ordenador.');
    if (!Object.keys(subs).length) return terminarConCal('Ningún móvil tiene los avisos activados.');
    webpush.setVapidDetails('https://josepmartinez05-web.github.io/laproductora/', av.vapid.publicKey, av.vapid.privateKey);

    let avisos;
    let dia = t.manana;
    if (PRUEBA) {
      avisos = [{ titulo: '🔔 Prueba de LaProductora', cuerpo: 'Los avisos enviados desde GitHub funcionan en este móvil.', dia: '', tag: 'lp-prueba' }];
    } else {
      const h = parseInt(aj.avisoHora, 10);
      let horaAviso = h >= 0 && h <= 23 ? h : 9;
      if (!aj.avisoHoraV2 && horaAviso === 18) horaAviso = 9; // antiguo valor por defecto
      if (t.hora < horaAviso) return terminarConCal(`Esperando a las ${horaAviso}:00 (en España son las ${t.hora}h).`);
      if (av.enviado === dia) return terminarConCal(`El aviso de mañana (${dia}) ya se envió.`);
      if (!eventos) eventos = (aj.calendario && aj.calendario.eventos) || [];
      avisos = eventos.filter((e) => e.fecha === dia).map(textoAviso);
      if (!avisos.length) return terminarConCal(`Mañana (${dia}) no hay nada en el calendario.`);
      // Solo se envía una vez (si la app del ordenador ya lo ha enviado, no se repite)
      const reservado = await runTransaction(db, async (tr) => {
        const s = await tr.get(ref);
        if (((s.data() || {}).avisos || {}).enviado === dia) return false;
        tr.update(ref, { 'avisos.enviado': dia });
        return true;
      });
      if (!reservado) return terminarConCal(`El aviso de mañana (${dia}) ya se envió.`);
    }

    let enviados = 0;
    const caducadas = [];
    const errores = [];
    for (const [id, sub] of Object.entries(subs)) {
      for (const aviso of avisos) {
        try {
          await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(aviso), { TTL: 12 * 3600 });
          enviados++;
        } catch (e) {
          if (e.statusCode === 404 || e.statusCode === 410) {
            caducadas.push(id);
            break;
          }
          errores.push(`${sub.dispositivo || id}: ${e.statusCode || ''} ${e.body || e.message}`);
        }
      }
    }
    if (caducadas.length) await updateDoc(ref, Object.fromEntries(caducadas.map((id) => ['avisos.subs.' + id, deleteField()])));
    errores.forEach((e) => console.log('Error:', e));
    await terminarConCal(
      `${PRUEBA ? 'Prueba' : 'Aviso de ' + dia}: ${avisos.length} aviso(s) a ${Object.keys(subs).length - caducadas.length} móvil(es), ${enviados} entregados` +
        (errores.length ? `, ${errores.length} con error` : '') +
        (caducadas.length ? `, ${caducadas.length} móvil(es) dados de baja` : '') +
        '.'
    );
  } finally {
    await terminate(db).catch(() => {});
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('Error en los avisos:', e && (e.code || e.message || e));
    process.exit(1);
  });
