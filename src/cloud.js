'use strict';

/* =========================================================
   Cuentas y datos en la nube (Firebase)
   - Cada persona entra con su correo y contraseña.
   - Todas las cuentas autorizadas comparten el mismo material, presupuestos y ajustes.
   - Los cambios se sincronizan en tiempo real y funcionan sin conexión (se envían al volver).
   Estructura en Firestore:
     config/miembros   { emails: [...], admins: [...] }
     config/ajustes    { ajustes, categorias, roles, avisos }
                       avisos = { vapid, subs: { id: suscripción de cada móvil }, enviado: 'AAAA-MM-DD' }
     materiales/{id}   un documento por material (foto incluida)
     presupuestos/{id} un documento por presupuesto
   ========================================================= */

const Cloud = (() => {
  let app = null;
  let auth = null;
  let db = null;
  let unsubs = [];
  // Último contenido conocido de cada documento (para enviar solo lo que cambia)
  const sync = { materiales: new Map(), presupuestos: new Map(), ajustes: null };
  let onRemoto = null; // callback cuando llegan cambios de otra persona
  let avisosDoc = {}; // avisos al móvil: claves y móviles suscritos (no forman parte de DB)
  const soloAjustes = (a) => JSON.stringify({ ajustes: a.ajustes, categorias: a.categorias, roles: a.roles });

  const cfg = () => (emulador() && emulador().config) || window.FIREBASE_CONFIG;
  // emulador local (solo para pruebas)
  const emulador = () => (window.api && window.api.emulador) || window.__LP_EMULADOR__ || null;
  const norm = (e) => String(e || '').trim().toLowerCase();
  const limpio = (o) => JSON.parse(JSON.stringify(o)); // Firestore no admite undefined

  function disponible() {
    return !!(cfg() && window.FB);
  }

  function init() {
    if (!disponible()) return false;
    if (app) return true;
    app = FB.initializeApp(cfg());
    auth = FB.getAuth(app);
    try {
      db = FB.initializeFirestore(app, {
        localCache: FB.persistentLocalCache({ tabManager: FB.persistentSingleTabManager() }),
      });
    } catch (e) {
      console.warn('Sin caché persistente, uso memoria', e);
      db = FB.initializeFirestore(app, { localCache: FB.memoryLocalCache() });
    }
    const emu = emulador();
    if (emu) {
      FB.connectAuthEmulator(auth, `http://${emu.host}:${emu.auth}`, { disableWarnings: true });
      FB.connectFirestoreEmulator(db, emu.host, emu.firestore);
    }
    return true;
  }

  const usuario = () => (auth && auth.currentUser) || null;
  const email = () => norm(usuario() && usuario().email);
  const onAuth = (cb) => FB.onAuthStateChanged(auth, cb);
  const login = (correo, pass) => FB.signInWithEmailAndPassword(auth, norm(correo), pass);
  const recuperar = (correo) => FB.sendPasswordResetEmail(auth, norm(correo));

  async function logout() {
    parar();
    await FB.signOut(auth);
  }

  async function cambiarPassword(actual, nueva) {
    const u = usuario();
    const cred = FB.EmailAuthProvider.credential(u.email, actual);
    await FB.reauthenticateWithCredential(u, cred);
    await FB.updatePassword(u, nueva);
  }

  // ---- Miembros ----
  const refMiembros = () => FB.doc(db, 'config', 'miembros');

  // Devuelve { acceso, admin, primerUsuario, miembros }
  async function comprobarAcceso() {
    const yo = email();
    let snap;
    try {
      snap = await FB.getDoc(refMiembros());
    } catch (e) {
      if (e.code === 'permission-denied') return { acceso: false };
      throw e;
    }
    if (!snap.exists()) {
      // Primera vez: quien entra primero queda como administrador
      const m = { emails: [yo], admins: [yo] };
      await FB.setDoc(refMiembros(), m);
      return { acceso: true, admin: true, primerUsuario: true, miembros: m };
    }
    const m = snap.data();
    const acceso = (m.emails || []).map(norm).includes(yo);
    return { acceso, admin: acceso && (m.admins || []).map(norm).includes(yo), miembros: m };
  }

  async function crearUsuario(correo, pass) {
    correo = norm(correo);
    // Se usa una segunda instancia para no cerrar la sesión del administrador
    const sec = FB.initializeApp(cfg(), 'alta-' + Date.now());
    const secAuth = FB.getAuth(sec);
    await FB.setPersistence(secAuth, FB.inMemoryPersistence);
    const emu = emulador();
    if (emu) FB.connectAuthEmulator(secAuth, `http://${emu.host}:${emu.auth}`, { disableWarnings: true });
    let yaExistia = false;
    try {
      await FB.createUserWithEmailAndPassword(secAuth, correo, pass);
      await FB.signOut(secAuth);
    } catch (e) {
      if (e.code === 'auth/email-already-in-use') yaExistia = true;
      else throw e;
    } finally {
      await FB.deleteApp(sec).catch(() => {});
    }
    await FB.updateDoc(refMiembros(), { emails: FB.arrayUnion(correo) });
    return { yaExistia };
  }
  const quitarMiembro = (correo) =>
    FB.updateDoc(refMiembros(), { emails: FB.arrayRemove(norm(correo)), admins: FB.arrayRemove(norm(correo)) });
  const setAdmin = (correo, si) =>
    FB.updateDoc(refMiembros(), { admins: si ? FB.arrayUnion(norm(correo)) : FB.arrayRemove(norm(correo)) });

  // ---- Datos ----
  const colMat = () => FB.collection(db, 'materiales');
  const colPres = () => FB.collection(db, 'presupuestos');
  const refAjustes = () => FB.doc(db, 'config', 'ajustes');

  // Lee todo una vez. Devuelve null si la nube está vacía.
  async function cargar() {
    const [ms, ps, aj] = await Promise.all([FB.getDocs(colMat()), FB.getDocs(colPres()), FB.getDoc(refAjustes())]);
    sync.materiales.clear();
    sync.presupuestos.clear();
    sync.ajustes = null;
    const materiales = [];
    const presupuestos = [];
    ms.forEach((d) => {
      const o = d.data();
      materiales.push(o);
      sync.materiales.set(d.id, JSON.stringify(o));
    });
    ps.forEach((d) => {
      const o = d.data();
      presupuestos.push(o);
      sync.presupuestos.set(d.id, JSON.stringify(o));
    });
    const a = aj.exists() ? aj.data() : null;
    avisosDoc = (a && a.avisos) || {};
    if (a) sync.ajustes = soloAjustes(a);
    if (!a && !materiales.length && !presupuestos.length) return null;
    const { avisos, ...resto } = a || {};
    return { materiales, presupuestos, ...resto };
  }

  const ajustesDe = (DB) => limpio({ ajustes: DB.ajustes, categorias: DB.categorias, roles: DB.roles });

  // Envía a la nube solo lo que ha cambiado desde la última sincronización
  async function guardar(DB) {
    const ops = [];
    for (const [nombre, col, lista] of [
      ['materiales', colMat(), DB.materiales],
      ['presupuestos', colPres(), DB.presupuestos],
    ]) {
      const mapa = sync[nombre];
      const vivos = new Set();
      for (const o of lista) {
        if (!o || !o.id) continue;
        vivos.add(o.id);
        const j = JSON.stringify(o);
        if (mapa.get(o.id) !== j) {
          ops.push((b) => b.set(FB.doc(col, o.id), limpio(o)));
          mapa.set(o.id, j);
        }
      }
      for (const id of [...mapa.keys()]) {
        if (!vivos.has(id)) {
          ops.push((b) => b.delete(FB.doc(col, id)));
          mapa.delete(id);
        }
      }
    }
    const a = ajustesDe(DB);
    const ja = soloAjustes(a);
    if (ja !== sync.ajustes) {
      // mergeFields: no tocar los avisos (los guarda cada móvil por su cuenta)
      ops.push((b) => b.set(refAjustes(), a, { mergeFields: ['ajustes', 'categorias', 'roles'] }));
      sync.ajustes = ja;
    }
    // Lotes de máximo 400 operaciones. No se espera a la confirmación del servidor:
    // sin conexión, Firestore guarda los cambios y los envía al volver.
    for (let i = 0; i < ops.length; i += 400) {
      const b = FB.writeBatch(db);
      ops.slice(i, i + 400).forEach((f) => f(b));
      b.commit().catch((e) => console.error('Error al guardar en la nube', e));
    }
    return ops.length;
  }

  // Escucha cambios hechos por otras personas y los aplica sobre DB
  function escuchar(getDB, callback) {
    parar();
    onRemoto = callback;
    const aplicarColeccion = (nombre) => (snap) => {
      const DB = getDB();
      const mapa = sync[nombre];
      let cambios = 0;
      snap.docChanges().forEach((ch) => {
        const id = ch.doc.id;
        if (ch.type === 'removed') {
          if (!mapa.has(id)) return;
          mapa.delete(id);
          DB[nombre] = DB[nombre].filter((x) => x.id !== id);
          cambios++;
          return;
        }
        const o = ch.doc.data();
        const j = JSON.stringify(o);
        if (mapa.get(id) === j) return; // eco de un cambio propio
        mapa.set(id, j);
        const existente = DB[nombre].find((x) => x.id === id);
        if (existente) {
          // actualizar el mismo objeto (así no se rompe lo que se esté editando)
          Object.keys(existente).forEach((k) => delete existente[k]);
          Object.assign(existente, o);
        } else DB[nombre].push(o);
        cambios++;
      });
      if (cambios && onRemoto) onRemoto(nombre);
    };
    unsubs.push(FB.onSnapshot(colMat(), aplicarColeccion('materiales'), (e) => console.error(e)));
    unsubs.push(FB.onSnapshot(colPres(), aplicarColeccion('presupuestos'), (e) => console.error(e)));
    unsubs.push(
      FB.onSnapshot(
        refAjustes(),
        (snap) => {
          if (!snap.exists()) return;
          const a = snap.data();
          const avAntes = JSON.stringify(avisosDoc);
          avisosDoc = a.avisos || {};
          if (avAntes !== JSON.stringify(avisosDoc) && onRemoto) onRemoto('avisos');
          const j = soloAjustes(a);
          if (j === sync.ajustes) return;
          sync.ajustes = j;
          const DB = getDB();
          if (a.ajustes) Object.assign(DB.ajustes, a.ajustes);
          if (a.categorias) DB.categorias = a.categorias;
          if (a.roles) DB.roles = a.roles;
          if (onRemoto) onRemoto('ajustes');
        },
        (e) => console.error(e)
      )
    );
    unsubs.push(
      FB.onSnapshot(
        refMiembros(),
        (snap) => onRemoto && onRemoto('miembros', snap.exists() ? snap.data() : null),
        () => onRemoto && onRemoto('miembros', null) // sin permiso: me han quitado el acceso
      )
    );
  }

  function parar() {
    unsubs.forEach((u) => {
      try {
        u();
      } catch (_) {}
    });
    unsubs = [];
  }

  function mensajeError(e) {
    const c = (e && e.code) || '';
    const t = {
      'auth/invalid-credential': 'Correo o contraseña incorrectos.',
      'auth/wrong-password': 'Correo o contraseña incorrectos.',
      'auth/user-not-found': 'Correo o contraseña incorrectos.',
      'auth/invalid-email': 'El correo no es válido.',
      'auth/missing-password': 'Escribe la contraseña.',
      'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
      'auth/network-request-failed': 'Sin conexión a internet. Comprueba la red.',
      'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
      'auth/email-already-in-use': 'Ese correo ya tiene cuenta.',
      'auth/requires-recent-login': 'Por seguridad, vuelve a iniciar sesión e inténtalo otra vez.',
      'auth/user-disabled': 'Esta cuenta está desactivada.',
      'permission-denied': 'No tienes permiso para hacer esto.',
      unavailable: 'Sin conexión con el servidor.',
    }[c];
    return t || (e && e.message) || String(e);
  }

  // ---- Avisos al móvil ----
  const avisos = () => avisosDoc;
  const guardarSuscripcion = (id, sub) => FB.updateDoc(refAjustes(), { ['avisos.subs.' + id]: sub });
  const quitarSuscripciones = (ids) =>
    ids.length ? FB.updateDoc(refAjustes(), Object.fromEntries(ids.map((id) => ['avisos.subs.' + id, FB.deleteField()]))) : null;
  const guardarClaves = (vapid) => FB.updateDoc(refAjustes(), { 'avisos.vapid': vapid });
  // Marca el día como enviado. Devuelve false si otro ordenador ya lo ha enviado (así no llegan repetidos).
  const reservarEnvio = (dia, campo = 'enviado') =>
    FB.runTransaction(db, async (t) => {
      const s = await t.get(refAjustes());
      const av = (s.exists() && s.data().avisos) || {};
      if (av[campo] === dia) return false;
      t.update(refAjustes(), { ['avisos.' + campo]: dia });
      return true;
    });

  return {
    avisos, guardarSuscripcion, quitarSuscripciones, guardarClaves, reservarEnvio,
    disponible, init, usuario, email, onAuth, login, logout, recuperar, cambiarPassword,
    comprobarAcceso, crearUsuario, quitarMiembro, setAdmin, cargar, guardar, escuchar, parar, mensajeError,
  };
})();
