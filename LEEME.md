# LaProductora

App de escritorio para gestionar tu material audiovisual, compararlo con la competencia y crear presupuestos.

## Instalación

### Windows
1. Descarga **`LaProductora-Instalar-X.Y.Z.exe`** desde
   https://github.com/josepmartinez05-web/laproductora/releases/latest
2. Ábrelo. Si Windows muestra “Windows protegió su PC”, pulsa **Más información → Ejecutar de todas formas**
   (la app no está firmada digitalmente).
3. Se instala sola y crea un acceso directo **LaProductora** en el escritorio y en el menú Inicio.
4. Si tenías la versión en zip (por ejemplo en `D:\IA\LaProductora`), ya puedes borrar esa carpeta: tus datos no están ahí.

### Mac
1. Descarga el `.dmg` de la misma página (**arm64** = Apple M1/M2/M3/M4, **x64** = Intel).
2. Ábrelo y arrastra **LaProductora** a *Aplicaciones*.
3. La primera vez, en **Terminal**: `xattr -cr "/Applications/LaProductora.app"` y ábrela normalmente.

## Actualizaciones automáticas
- **Windows:** al abrir la app comprueba si hay una versión nueva, la descarga sola y pregunta
  *“¿Reiniciar y actualizar?”*. Si dices “Más tarde”, se instala al cerrar la app.
- **Mac:** te avisa de que hay versión nueva y abre la página de descarga.
- En *Ajustes → Versión y actualizaciones* ves tu versión y puedes buscar actualizaciones a mano.
- Tus datos (material, presupuestos, carpeta compartida) **nunca** se tocan al actualizar.

### Publicar una versión nueva (para desarrolladores)
1. Sube el número de `version` en `package.json` (por ejemplo `1.7.0`).
2. Crea y sube la etiqueta: `git tag v1.7.0 && git push origin v1.7.0`.
3. GitHub Actions crea el instalador de Windows y la app de Mac y los publica en *Releases*.

## Cómo funciona

**📦 Inventario** – Añade cada material (cámaras, ópticas, luces, cables, sonido…) con:
- stock (unidades), precio de alquiler por día y por hora,
- precio estimado de la competencia por día y por hora.
Viene con unos materiales de ejemplo que puedes borrar o editar.

**📷 Fotos reales del material** – La app busca sola en internet (Bing Imágenes, DuckDuckGo y Wikimedia)
la foto real de cada producto a partir del **nombre y la marca** (ej. "Sony FX6"):
- Al **añadir o editar** un material, en cuanto escribes el nombre aparecen fotos sugeridas y se elige la primera.
  Si no es la correcta, haz clic en otra.
- En el **Inventario** aparece el aviso *"Hay X materiales sin foto"* → **🌐 Buscar las fotos en internet**
  busca todas de golpe y te dice cuáles no ha encontrado.
- **Si no encuentra la foto**, la pones tú: *📷 Poner foto* → **Elegir archivo**, **arrastrarla** al recuadro,
  pegarla con **Ctrl+V** (⌘+V en Mac), pegar su **dirección (URL)** o buscarla en Google con tu navegador.
Revisa que cada foto sea la del producto correcto: cuanto más exacto sea el nombre (marca + modelo), mejor.
Las fotos aparecen en el inventario, en la comparativa, en el presupuesto y (si quieres) en el PDF.
Haz clic sobre una miniatura para verla en grande. Se necesita conexión a internet para la búsqueda.

**📘 Dossier PDF para clientes** – En *Inventario* → **📘 Dossier PDF para clientes**. Genera un catálogo
con portada de LaProductora, índice y todo tu material actualizado con fotos, en **castellano, català o los dos**.
Puedes elegir qué categorías salen, si se muestran los precios (por día, por día y hora, o sin precios), las unidades disponibles
y el texto de presentación. Los datos de contacto salen de *Ajustes → Datos de tu empresa*.

**📊 Competencia** – Tabla comparativa de tus precios vs. la competencia, con % y € de diferencia
(verde = eres más barato, rojo = más caro). Doble clic sobre un precio para editarlo al momento.

**🧾 Presupuestos**
1. *+ Nuevo presupuesto* → datos del cliente y del evento.
2. Elige **Por días** o **Por horas** y la duración.
3. *+ Añadir material* → elige cantidades de tu inventario (avisa si superas el stock).
   Se puede cambiar el precio o la duración de cada línea (vacío = duración del evento) y aplicar un descuento al material.
4. **🔌 Cableado necesario**: todos los materiales de la categoría *Cables* van aquí (botón *+ Añadir cables*).
   Elige cómo cobrarlo: **Según tarifa** (suma de los precios de cada cable), **Precio fijo** (un importe total) o **Gratis**.
   En el PDF salen desglosados bajo "Cableado necesario" con su total o "GRATIS".
5. **📡 Retransmisión del evento**: Canal TE, Canal TE24 y Redes sociales (y otros canales que añadas).
   Marca *Incluir*, pon el precio o marca **Gratis**. Los precios por defecto se cambian en Ajustes.
6. **Personal**: elige un puesto (tarifa por día u hora, nº de personas, duración).
7. **Transporte**: por kilómetros (€/km configurable) o importe fijo.
8. IVA editable (21% por defecto). El resumen calcula base imponible, IVA y total,
   y te muestra cuánto costaría ese mismo material a precios de la competencia.
9. **📄 Descargar PDF** para enviárselo al cliente o **🖨️ Imprimir** directamente (eliges impresora y copias).
   También tienes estos dos botones (⬇️ 🖨️) en la lista de presupuestos. Estados: borrador / enviado / aceptado / rechazado.

**⚙️ Ajustes** – Datos de tu empresa (salen en el PDF), IVA por defecto, validez, numeración,
€/km, condiciones, categorías, puestos de personal con sus tarifas y **copia de seguridad**.

Los datos se guardan automáticamente en tu ordenador:
- Windows: `%APPDATA%\LaProductora\datos.json`
- Mac: `~/Library/Application Support/LaProductora/datos.json`

### 👥 Cuentas: todos ven el mismo material y presupuestos (recomendado)
Cada persona entra con **su correo y su contraseña**. Todos ven el mismo material, presupuestos y ajustes,
y los cambios aparecen en los demás ordenadores al momento (sin Drive). Sin conexión también funciona:
los cambios se envían al volver internet.

- **La primera persona que entra queda como administradora** y se le pregunta si quiere subir sus datos.
- El administrador da de alta a los demás en *Ajustes → Usuarios*: correo + contraseña inicial.
  Desde ahí también puede quitar el acceso o hacer administrador a otra persona.
- Cada usuario puede cambiar su contraseña en *Ajustes → Mi cuenta*, o usar "¿Has olvidado la contraseña?".

Configuración (una sola vez, la hace el desarrollador):
1. En https://console.firebase.google.com crea un proyecto.
2. *Authentication → Método de inicio de sesión →* activa **Correo electrónico/contraseña**.
3. *Firestore Database → Crear base de datos* (ubicación europea, p. ej. `eur3`).
4. *Firestore → Reglas*: pega el contenido de `firestore.rules` y pulsa **Publicar**.
5. *Configuración del proyecto → Tus apps → Web (</>)*: copia el bloque `firebaseConfig`
   en `src/firebase-config.js` y publica una versión nueva.

Si `src/firebase-config.js` está en `null`, la app funciona sin cuentas (datos solo en el ordenador o
con la carpeta compartida de abajo).

### 🔄 Alternativa: carpeta compartida (Drive/OneDrive/Dropbox)
1. Instala LaProductora en cada ordenador.
2. Ten una carpeta de **Google Drive, OneDrive o Dropbox** sincronizada en todos ellos
   (por ejemplo `Google Drive/LaProductora`).
3. En el **primer ordenador** (el que ya tiene tu material): *Ajustes → Compartir datos entre ordenadores →
   📁 Elegir carpeta compartida…* y elige esa carpeta. Tus datos se copian ahí.
4. En **cada uno de los demás**: haz lo mismo y, cuando pregunte, elige **"Usar los datos de la carpeta"**.
5. A partir de ahí, lo que añadas o cambies en un ordenador aparece solo en los demás en unos segundos
   (lo que tarde Drive/OneDrive/Dropbox en sincronizar). Si dos ordenadores añaden cosas a la vez, se unen.
   Evita que dos personas editen *el mismo* material o presupuesto a la vez.

Si ya usabas la versión anterior ("Presupuestos Audiovisual"), la primera vez que abras LaProductora
tus materiales y presupuestos se copian automáticamente. Después puedes borrar la versión antigua.

## Para desarrolladores
```bash
npm install
npm start          # ejecutar en modo desarrollo
npm run build:firebase   # regenerar src/vendor/firebase.js
npm run dist:win   # generar instalador de Windows (en Windows)
npm run dist:mac   # generar app Mac (en Mac)
```
