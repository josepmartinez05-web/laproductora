// Prepara la versión web / móvil en dist-web/ (se publica en GitHub Pages con cada versión).
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const origen = path.join(raiz, 'src');
const destino = path.join(raiz, 'dist-web');
const { version } = require(path.join(raiz, 'package.json'));

fs.rmSync(destino, { recursive: true, force: true });
fs.cpSync(origen, destino, { recursive: true });

// Cada versión tiene su propia copia en el móvil: así se actualiza sola
const sw = path.join(destino, 'sw.js');
fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace('__VERSION__', version + '-' + Date.now()));
fs.writeFileSync(path.join(destino, 'version.json'), JSON.stringify({ version }));
// GitHub Pages: servir los archivos tal cual
fs.writeFileSync(path.join(destino, '.nojekyll'), '');

console.log('Versión web ' + version + ' lista en dist-web/');
