import { mkdir, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build, transform } from 'esbuild';
import { minify } from 'html-minifier-terser';

// --- Distribución de producción ---
// El código fuente conserva formato y comentarios; solo dist se minifica.
await rm('dist', { recursive: true, force: true });
await mkdir('dist/vendor', { recursive: true });
for (const [source, target] of [
  ['vue/dist/vue.global.prod.js', 'vue.js'],
  ['vuetify/dist/vuetify.min.js', 'vuetify.js'],
  ['vuetify/dist/vuetify.min.css', 'vuetify.css'],
  ['xlsx/dist/xlsx.full.min.js', 'xlsx.js'],
])
  await copyFile('node_modules/' + source, 'dist/vendor/' + target);

// El icono se publica sin alterar la imagen original.
for (const file of ['favicon.png', 'favicon.ico']) await copyFile('src/' + file, 'dist/' + file);

const { pdfFonts } = await import('./scripts/build-fonts.mjs');
for (const name of ['pdfkit', 'svg-to-pdfkit'])
  await copyFile('node_modules/' + name + '/LICENSE', 'dist/licenses/' + name + '.txt');

// El exportador se carga únicamente al descargar el PDF.
const [{ contents: pdfExporter }] = (
  await build({
    stdin: {
      contents:
        "export {default as PDFDocument} from 'pdfkit/js/pdfkit.standalone.js'; export {default as drawSvg} from 'svg-to-pdfkit';" +
        'export const pdfFonts = ' +
        JSON.stringify(pdfFonts) +
        ';',
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'esm',
    minify: true,
    write: false,
    target: 'es2020',
    legalComments: 'eof',
  })
).outputFiles;
const pdfPath =
  'vendor/pdf-export-' +
  createHash('sha256').update(pdfExporter).digest('hex').slice(0, 12) +
  '.js';
await writeFile('dist/' + pdfPath, pdfExporter);

// La información de Configuración se empaqueta con la misma revisión que la aplicación.
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const changelog = await readFile('CHANGELOG.md', 'utf8');
const history = changelog
  .split(/^#{1,6}[ \t]+(?=\d)/m)
  .filter((section) => /^\d/.test(section))
  .map((section) => {
    const [releaseVersion, ...lines] = section.trim().split('\n');
    return {
      version: releaseVersion,
      changes: lines.filter((line) => line.startsWith('- ')).map((line) => line.slice(2)),
    };
  });
await writeFile(
  'dist/release-info.js',
  'globalThis.StudioRelease=' +
    JSON.stringify({ version, recent: history.slice(0, 4), history }) +
    ';\n',
);

// No se renombran propiedades públicas utilizadas por las plantillas de Vue.
for (const file of [
  'app.js',
  'catalog.js',
  'components.js',
  'designer.js',
  'pdf.js',
  'style.css',
]) {
  let source = await readFile('src/' + file, 'utf8');
  if (file === 'pdf.js') source = source.replace('vendor/pdf-export.js', pdfPath);
  // Las plantillas de los controles son HTML dentro de cadenas JavaScript.
  if (file === 'components.js' || file === 'designer.js') {
    for (const match of [...source.matchAll(/template: `([\s\S]*?)`/g)]) {
      const template = await minify(match[1], { collapseWhitespace: true, caseSensitive: true });
      source = source.replace(match[0], 'template: ' + JSON.stringify(template));
    }
  }
  const result = await transform(source, {
    loader: file.endsWith('.css') ? 'css' : 'js',
    minify: true,
    target: 'es2020',
  });
  await writeFile('dist/' + file, result.code);
}
// Cada URL identifica su contenido y evita mezclar recursos de versiones distintas.
let html = await readFile('src/index.html', 'utf8');
for (const match of [...html.matchAll(/(?:src|href)="([^"?#]+\.(?:js|css))"/g)]) {
  const file = match[1];
  const hash = createHash('sha256')
    .update(await readFile('dist/' + file))
    .digest('hex')
    .slice(0, 12);
  html = html.replace(match[0], match[0].slice(0, -1) + '?v=' + hash + '"');
}
// Conserva las directivas, atributos entrecomillados y mayúsculas de Vue/SVG.
await writeFile(
  'dist/index.html',
  await minify(html, {
    collapseWhitespace: true,
    removeComments: true,
    caseSensitive: true,
    keepClosingSlash: true,
  }),
);
