import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseHTML } from 'linkedom';
import { compile } from '@vue/compiler-dom';
import vm from 'node:vm';

// Compila el DOM real: detecta expresiones rotas que las pruebas de setup no ven.
for (const directory of ['src', 'dist']) {
  const html = await readFile(`${directory}/index.html`, 'utf8');
  const { document } = parseHTML(html);
  const template = document.querySelector('#app').innerHTML;
  assert.ok(template.includes('v-app'));
  const { code } = compile(template, { mode: 'function' });
  new Function('Vue', code);
  for (const file of ['app.js', 'catalog.js', 'components.js', 'designer.js', 'pdf.js']) {
    new vm.Script(await readFile(`${directory}/${file}`, 'utf8'));
  }
}
// Impide publicar de nuevo copias sin minificar de los archivos propios.
for (const file of [
  'index.html',
  'app.js',
  'catalog.js',
  'components.js',
  'designer.js',
  'pdf.js',
  'style.css',
]) {
  const source = await readFile(`src/${file}`, 'utf8');
  const built = await readFile(`dist/${file}`, 'utf8');
  assert.ok(built.length < source.length * 0.9, `${file} debe estar minificado`);
}
console.log('Plantillas y archivos de producción válidos y minificados.');

// Los SVG exportados deben disponer de fuentes reales, con sus licencias locales.
const fontContext = { document: { createElement: () => ({}), head: { appendChild() {} } } };
vm.runInNewContext(await readFile('dist/fonts.js', 'utf8'), fontContext);
assert.equal(Object.keys(fontContext.StudioFonts).length, 10);
for (const css of Object.values(fontContext.StudioFonts))
  assert.match(css, /data:font\/woff2;base64,/);
const pdfSource = await readFile('dist/pdf.js', 'utf8');
const pdfModule = /vendor\/pdf-export-[a-f0-9]+\.js/.exec(pdfSource)?.[0];
assert.ok(pdfModule, 'El exportador PDF se carga por separado');
const { pdfFonts } = await import('../dist/' + pdfModule);
assert.deepEqual(Object.keys(pdfFonts), Object.keys(fontContext.StudioFonts));
for (const font of Object.values(pdfFonts))
  assert.equal(Buffer.from(font, 'base64').subarray(0, 4).toString(), 'wOFF');
for (const slug of [
  'trade-winds',
  'permanent-marker',
  'dm-sans',
  'oswald',
  'space-grotesk',
  'playfair-display',
  'courier-prime',
  'cutive-mono',
  'special-elite',
  'ibm-plex-mono',
]) {
  assert.ok((await readFile(`dist/licenses/${slug}.txt`, 'utf8')).length > 100);
}
const builtHtml = await readFile('dist/index.html', 'utf8');
assert.match(builtHtml, /<genre-select/);
for (const directory of ['src', 'dist']) {
  const shared = {};
  vm.runInNewContext(await readFile(`${directory}/components.js`, 'utf8'), shared);
  vm.runInNewContext(await readFile(`${directory}/designer.js`, 'utf8'), shared);
  for (const component of Object.values(shared.StudioComponents)) {
    const { code } = compile(component.template, { mode: 'function' });
    new Function('Vue', code);
  }
}
assert.doesNotMatch(builtHtml, /<datalist/);

// Las URL publicadas deben coincidir con el contenido exacto de cada recurso.
for (const match of builtHtml.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))\?v=([a-f0-9]+)"/g)) {
  const bytes = await readFile('dist/' + match[1]);
  assert.equal(match[2], createHash('sha256').update(bytes).digest('hex').slice(0, 12));
}
assert.doesNotMatch(builtHtml, /(?:src|href)="[^"?]+\.(?:js|css)"/);

// Las dos vistas deben ofrecer las mismas operaciones y condiciones por disco.
for (const directory of ['src', 'dist']) {
  const { document } = parseHTML(await readFile(directory + '/index.html', 'utf8'));
  const actions = (selector) =>
    Array.from(document.querySelectorAll(selector)).map((button) => ({
      action: button.getAttribute('@click'),
      condition: button.getAttribute('v-if'),
      label: button.getAttribute(':aria-label'),
    }));
  assert.deepEqual(
    actions('.mobile-disc-actions button'),
    actions('.desktop-disc-table tbody td:last-child button'),
    'La lista móvil debe conservar todas las acciones por fila',
  );
}

// Las cuatro familias de máquina de escribir contienen WOFF2 reales para SVG/PDF.
for (const family of ['Courier Prime', 'Cutive Mono', 'Special Elite', 'IBM Plex Mono']) {
  const css = fontContext.StudioFonts[family];
  assert.ok(css, family + ' debe estar incluida en la distribución');
  const data = /base64,([a-zA-Z0-9+/=]+)/.exec(css)?.[1];
  assert.equal(Buffer.from(data, 'base64').subarray(0, 4).toString(), 'wOF2');
}
