// Compila las pantallas de la Suite a ../public (una página HTML por pantalla, con fotos y fuentes dentro).
//   npm run build:suite   (desde la raíz del proyecto)
// - portada.html portada de nfsim.cl            (res/portada.html)
// - demo.html   demo completa y carta de cada local (/demo y /carta?local=…&mesa=…)
// - pro.html    inicio de sesión y panel NFSim Pro (/ingresar y /panel)
const fs = require('fs'),
  path = require('path'),
  es = require('esbuild');
process.chdir(__dirname);
const out = path.join(__dirname, '..', 'public');
const read = (f) => fs.readFileSync(f, 'utf8');
const data = (n) =>
  'data:' +
  { svg: 'image/svg+xml', webp: 'image/webp', woff: 'font/woff', woff2: 'font/woff2' }[n.split('.').pop()] +
  ';base64,' +
  fs.readFileSync('res/' + n).toString('base64');
const publicAssets = Object.fromEntries(
  fs
    .readdirSync('res')
    .filter((f) => /\.(svg|webp)$/.test(f))
    .map((f) => [f.split('.')[0], data(f)]),
);
function page(kind, title) {
  const script = es
    .buildSync({
      entryPoints: [path.join(__dirname, 'src', kind + '.jsx')],
      write: false,
      bundle: true,
      jsx: 'automatic',
      minify: true,
      target: 'es2020',
      nodePaths: [path.join(__dirname, '..', 'node_modules')],
      define: { 'process.env.NODE_ENV': '"production"' },
    })
    .outputFiles[0].text.replaceAll('</script', '<\\/script');
  const css = [read('src/common.css'), read('src/' + kind + '.css')]
    .join('\n')
    .replace(/asset\(([^)]+)\)/g, (s, f) => 'url(' + data(f) + ')');
  const assets = { ...publicAssets };
  if (kind === 'admin') {
    delete assets.table;
    delete assets.scene;
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${title}</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#fff"><meta name="robots" content="noindex,nofollow"><link rel="icon" href="${data('mesa.svg')}"><style>${css}</style></head><body><div id="app"></div><noscript>Activa JavaScript para usar NFSim.</noscript><script>window.assets=${JSON.stringify(assets)};\n${script}</script></body></html>`;
}
fs.writeFileSync(path.join(out, 'demo.html'), page('demo', 'NFSim · Experiencia NFC'));
fs.writeFileSync(path.join(out, 'pro.html'), page('admin', 'NFSim Pro · Acceso a tu local'));
fs.writeFileSync(
  path.join(out, 'portada.html'),
  read('res/portada.html')
    .replaceAll('https://nfsim.cl/demo', '/demo')
    .replaceAll('https://nfsim.cl/ingresar', '/ingresar'),
);
console.log('Suite compilada en public/: portada.html, demo.html, pro.html');
