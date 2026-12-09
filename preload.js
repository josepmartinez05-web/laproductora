const { contextBridge, ipcRenderer } = require('electron');

const argEmu = (process.argv || []).find((a) => a.startsWith('--lp-emulador='));
const emulador = argEmu
  ? (([host, auth, firestore]) => ({
      host,
      auth: +auth,
      firestore: +firestore,
      config: { apiKey: 'demo-key', authDomain: 'demo-laproductora.firebaseapp.com', projectId: 'demo-laproductora' },
    }))(argEmu.split('=')[1].split(':'))
  : null;

contextBridge.exposeInMainWorld('api', {
  emulador,
  load: () => ipcRenderer.invoke('data:load'),
  save: (data) => ipcRenderer.invoke('data:save', data),
  shareInfo: () => ipcRenderer.invoke('share:info'),
  shareElegir: () => ipcRenderer.invoke('share:elegir'),
  shareActivar: (carpeta, modo, datosActuales) => ipcRenderer.invoke('share:activar', { carpeta, modo, datosActuales }),
  shareDesactivar: (datosActuales) => ipcRenderer.invoke('share:desactivar', datosActuales),
  shareAbrir: () => ipcRenderer.invoke('share:abrir'),
  onDatosExternos: (fn) => ipcRenderer.on('data:externo', () => fn()),
  exportBackup: (data) => ipcRenderer.invoke('backup:export', data),
  importBackup: () => ipcRenderer.invoke('backup:import'),
  searchImages: (q) => ipcRenderer.invoke('image:search', q),
  fetchImage: (url) => ipcRenderer.invoke('image:fetch', url),
  preciosCombustible: () => ipcRenderer.invoke('combustible:precios'),
  leerCalendario: (enlace) => ipcRenderer.invoke('calendario:leer', enlace),
  openExternal: (url) => ipcRenderer.invoke('open:external', url),
  printDoc: (html, titulo) => ipcRenderer.invoke('doc:print', { html, titulo }),
  appVersion: () => ipcRenderer.invoke('app:version'),
  updateEstado: () => ipcRenderer.invoke('update:estado'),
  updateBuscar: () => ipcRenderer.invoke('update:buscar'),
  updateInstalar: () => ipcRenderer.invoke('update:instalar'),
  onUpdateEstado: (fn) => ipcRenderer.on('update:estado', (_e, est) => fn(est)),
  pushClaves: () => ipcRenderer.invoke('push:claves'),
  pushEnviar: (subs, vapid, avisos) => ipcRenderer.invoke('push:enviar', { subs, vapid, avisos }),
  avisoLocal: (titulo, cuerpo, dia) => ipcRenderer.invoke('aviso:local', { titulo, cuerpo, dia }),
  onAvisoAbrir: (fn) => ipcRenderer.on('aviso:abrir', (_e, dia) => fn(dia)),
  exportPdf: (html, fileName) => ipcRenderer.invoke('pdf:export', { html, fileName }),
});
