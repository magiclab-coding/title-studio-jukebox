import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import path from 'node:path';
import { chromium } from 'playwright';

// Sirve la distribución real para comprobar el editor y sus controles en navegador.
const root = path.resolve('dist');
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};
const server = createServer(async (req, res) => {
  try {
    const file = path.resolve(
      root,
      '.' + new URL(req.url, 'http://localhost').pathname.replace(/\/$/, '/index.html'),
    );
    if (!file.startsWith(root + path.sep)) throw Error('Ruta no válida');
    res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(await readFile(file));
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch();
await mkdir('.test-artifacts', { recursive: true });

const pt = (mm) => Math.round(((mm * 72) / 25.4) * 1e6) / 1e6;
function pdfCommands(bytes) {
  const source = bytes.toString('latin1');
  return Array.from(source.matchAll(/\/Length (\d+)\s+\/Filter \/FlateDecode\s*>>\nstream\n/g))
    .map((match) => {
      const start = match.index + match[0].length;
      return inflateSync(bytes.subarray(start, start + Number(match[1]))).toString('latin1');
    })
    .join('\n');
}

try {
  async function checkOpenCatalog(width) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width < 500 });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const releaseId = 'acebc449-3131-4717-9e88-394e05adcd4f';
    const recordingA = 'c0d18935-362b-4859-8129-0ceaa17d0984';
    const recordingB = 'ade07ba8-a4ee-49c7-8fd1-91a00f67841c';
    let officialPreview = false;
    const artist = 'Artista de prueba';
    const release = {
      id: releaseId,
      title: 'Sencillo de prueba',
      'artist-credit': [{ name: artist }],
      date: '1962-03-15',
      country: 'ES',
      'label-info': [{ 'catalog-number': 'TS-001', label: { name: 'Sello de prueba' } }],
    };
    const track = (number, title, id) => ({
      number,
      title,
      recording: { id, isrcs: number === 'B' && officialPreview ? ['ESABC2600001'] : [] },
    });
    try {
      await page.route('https://api.audius.co/v1/tracks?**', (route) => {
        assert.equal(new URL(route.request().url()).searchParams.get('isrc'), 'ESABC2600001');
        return route.fulfill({
          json: {
            data: [
              {
                id: 'TEST',
                isrc: 'ESABC2600001',
                preview_cid: 'clip',
                permalink: '/artista/cancion',
              },
            ],
          },
        });
      });
      await page.route('https://musicbrainz.org/ws/2/**', async (route) => {
        const url = new URL(route.request().url());
        const headers = { 'access-control-allow-origin': '*' };
        if (url.pathname === '/ws/2/artist') {
          await route.fulfill({
            headers,
            json: {
              artists: [{ name: 'Queen' }, { name: 'Elvis Presley' }, { name: 'Elvis Costello' }],
            },
          });
        } else if (url.pathname === '/ws/2/label') {
          await route.fulfill({ headers, json: { labels: [] } });
        } else if (url.pathname === '/ws/2/recording') {
          const query = url.searchParams.get('query');
          await route.fulfill({
            headers,
            json: {
              recordings: query.toLowerCase().includes('canción abierta')
                ? [{ releases: [{ ...release, media: [{ format: '7" Vinyl' }] }] }]
                : [],
            },
          });
        } else if (url.pathname === '/ws/2/release') {
          assert.ok(url.searchParams.get('query').includes('format:'));
          const query = url.searchParams.get('query');
          if (/qeen|elbis/.test(query)) return route.fulfill({ headers, json: { releases: [] } });
          assert.ok(
            query.includes('catno:"ts-001"') ||
              query.includes('artist:"queen"') ||
              query.includes('artist:"elvis"') ||
              query.includes('artist:"elvis presley"') ||
              query.includes('artist:"artista discogs"') ||
              query.includes('release:ts ') ||
              (query.includes('tag:"soul"') && query.includes('date:1979*')),
          );
          await route.fulfill({
            headers,
            json: { releases: [{ ...release, media: [{ format: '7" Vinyl' }] }] },
          });
        } else {
          assert.equal(url.pathname, '/ws/2/release/' + releaseId);
          await route.fulfill({
            headers,
            json: {
              ...release,
              'cover-art-archive': { front: true },
              media: [
                {
                  format: '7" Vinyl',
                  tracks: [
                    track('A', 'Canción abierta', recordingA),
                    track('B', 'Otra canción', recordingB),
                  ],
                },
              ],
            },
          });
        }
      });
      await page.route('https://query.wikidata.org/sparql?**', async (route) => {
        const query = new URL(route.request().url()).searchParams.get('query');
        assert.ok(query.includes(recordingA) && query.includes(recordingB));
        await route.fulfill({
          headers: { 'access-control-allow-origin': '*' },
          json: {
            results: {
              bindings: [
                [recordingA, 'Abierta.wav'],
                [recordingB, 'Restringida.wav'],
              ].map(([value, name]) => ({
                mbid: { value },
                file: { value: 'http://commons.wikimedia.org/wiki/Special:FilePath/' + name },
              })),
            },
          },
        });
      });
      await page.route('https://commons.wikimedia.org/w/api.php?**', async (route) => {
        const headers = {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': 'api-user-agent',
        };
        if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        await route.fulfill({
          headers,
          json: {
            query: {
              pages: [
                ['Abierta.wav', 'cc-by-4.0'],
                ['Restringida.wav', 'cc-by-nc-4.0'],
              ].map(([file, value]) => ({
                title: 'File:' + file,
                imageinfo: [
                  {
                    url: 'https://upload.wikimedia.org/wikipedia/commons/a/a0/' + file,
                    descriptionurl: 'https://commons.wikimedia.org/wiki/File:' + file,
                    mime: 'audio/wav',
                    extmetadata: { License: { value }, Artist: { value: 'Intérprete de prueba' } },
                  },
                ],
              })),
            },
          },
        });
      });
      await page.route('https://coverartarchive.org/**', (route) =>
        route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="38" height="38"><rect width="38" height="38" fill="#213d36"/><circle cx="19" cy="19" r="13" fill="#f3d9ae"/><circle cx="19" cy="19" r="3" fill="#213d36"/></svg>',
        }),
      );
      // WAV PCM de cinco segundos para validar el reproductor sin depender de un CDN.
      const wav = Buffer.alloc(80044);
      wav.write('RIFF', 0);
      wav.writeUInt32LE(wav.length - 8, 4);
      wav.write('WAVEfmt ', 8);
      wav.writeUInt32LE(16, 16);
      wav.writeUInt16LE(1, 20);
      wav.writeUInt16LE(1, 22);
      wav.writeUInt32LE(8000, 24);
      wav.writeUInt32LE(16000, 28);
      wav.writeUInt16LE(2, 32);
      wav.writeUInt16LE(16, 34);
      wav.write('data', 36);
      wav.writeUInt32LE(wav.length - 44, 40);
      await page.route('https://upload.wikimedia.org/wikipedia/commons/**', (route) =>
        route.fulfill({ contentType: 'audio/wav', body: wav }),
      );
      await page.route('https://api.audius.co/v1/tracks/TEST/stream?preview=true', (route) =>
        route.fulfill({ contentType: 'audio/wav', body: wav }),
      );
      await page.goto('http://127.0.0.1:' + server.address().port);
      await page.locator('.icon-rail').getByRole('button', { name: 'Discos', exact: true }).click();
      assert.equal(await page.locator('.catalog-media').count(), 0);
      await page
        .locator('.icon-rail')
        .getByRole('button', { name: 'Ajustes', exact: true })
        .click();
      const catalogToggle = page.getByRole('switch', { name: 'Catálogo externo' });
      assert.equal(await catalogToggle.isChecked(), false);
      await catalogToggle.check();
      await page.locator('.icon-rail').getByRole('button', { name: 'Discos', exact: true }).click();
      await page.getByRole('button', { name: 'Añadir disco', exact: true }).click();
      const dialog = page.locator('.card-form-modal');
      await dialog.getByText('Buscar en MusicBrainz', { exact: true }).click();
      const intents = await page.evaluate(() => [
        StudioCatalog.interpretSearch('discis de soul de 1979'),
        StudioCatalog.interpretSearch('gramdws hits de Queen'),
        StudioCatalog.interpretSearch('soul de finales de los 70, preferiblemente Motown'),
      ]);
      assert.equal(intents[0].description, 'soul · 1979');
      assert.equal(intents[1].description, 'grandes éxitos · queen');
      assert.equal(intents[2].description, 'soul · 1977–1979 · motown');
      const input = dialog.getByLabel('Qué buscas', { exact: true });
      await input.fill('eLViS');
      await dialog.getByRole('button', { name: 'Elvis Presley', exact: true }).waitFor();
      const variants = await page.evaluate(async () => {
        const collections = [];
        for (const variant of ['ELVIS', 'eLvIs', '  ELVIS   PRESLEY ', 'elvis presley']) {
          const response = await StudioCatalog.contextualSearch(variant, true, undefined, true);
          collections.push(response.results.map((entry) => entry.id));
        }
        return collections;
      });
      assert.ok(variants[0].length);
      assert.deepEqual(variants[0], variants[1]);
      assert.ok(variants[2].length);
      assert.deepEqual(variants[2], variants[3]);
      await input.fill('  eLbIs  ');
      await dialog.getByRole('button', { name: 'Elvis Presley', exact: true }).waitFor();
      await dialog.getByRole('button', { name: 'Buscar', exact: true }).click();
      await dialog.getByText('Resultados para elvis', { exact: true }).waitFor();
      await dialog
        .getByRole('img', { name: 'Carátula de Sencillo de prueba', exact: true })
        .waitFor();
      await input.fill('Qeen');
      await dialog.getByRole('button', { name: 'Queen', exact: true }).waitFor();
      await dialog.getByRole('button', { name: 'Buscar', exact: true }).click();
      await dialog.getByText('Resultados para Queen', { exact: true }).waitFor();
      await dialog.screenshot({
        path: `.test-artifacts/catalogo-correccion-${width}.png`,
        animations: 'disabled',
      });
      await dialog.getByRole('button', { name: 'Buscar «Qeen»', exact: true }).click();
      await dialog.getByText(/Sin resultados/).waitFor();
      await input.fill('sul de 1979');
      await dialog.getByRole('button', { name: 'soul de 1979', exact: true }).waitFor();
      await dialog.getByLabel('Qué buscas', { exact: true }).fill('TS-001');
      await dialog.getByRole('button', { name: 'Buscar', exact: true }).click();
      await dialog
        .getByRole('img', { name: 'Carátula de Sencillo de prueba', exact: true })
        .waitFor();
      await dialog.screenshot({
        path: `.test-artifacts/catalogo-resultados-${width}.png`,
        animations: 'disabled',
      });
      await dialog.getByRole('button', { name: /Sencillo de prueba/ }).click();
      await dialog.getByRole('img', { name: 'Carátula de la edición seleccionada' }).waitFor();
      await dialog.getByRole('button', { name: 'Usar estas pistas' }).click();
      await dialog.getByText('Datos importados. Revísalos antes de guardar.').waitFor();
      assert.equal(
        await dialog.getByLabel('Canción A', { exact: true }).inputValue(),
        'Canción abierta',
      );
      assert.equal(
        await dialog.getByLabel('Canción B', { exact: true }).inputValue(),
        'Otra canción',
      );
      await dialog.screenshot({
        path: `.test-artifacts/catalogo-musical-${width}.png`,
        animations: 'disabled',
      });
      await dialog.getByRole('button', { name: 'Guardar disco', exact: true }).click();
      const media = page.locator(
        width < 500 ? '.mobile-disc-list .catalog-media' : '.desktop-disc-table .catalog-media',
      );
      const play = media.getByRole('button', { name: /Reproducir cara A/ });
      await play.click();
      await page.waitForFunction(() => {
        const audio = document.querySelector('.catalog-player audio');
        return audio?.readyState >= 2 && !audio.paused;
      });
      assert.ok(
        await page.locator('.catalog-player').evaluate((player) => {
          const bounds = player.getBoundingClientRect();
          return bounds.top >= 0 && bounds.bottom <= innerHeight;
        }),
      );
      assert.equal(await media.getByRole('button', { name: /Reproducir cara B/ }).count(), 0);
      assert.ok(await media.getByRole('img', { name: 'Carátula' }).isVisible());
      await page.screenshot({
        path: `.test-artifacts/catalogo-reproduccion-${width}.png`,
        animations: 'disabled',
      });
      await page.getByRole('button', { name: 'Cerrar reproductor', exact: true }).click();
      await page.reload();
      await play.waitFor();
      // Simula un disco manual guardado antes de que existiera el catálogo.
      officialPreview = true;
      await page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem('title-studio-v3'));
        const card = saved.collections.flatMap((group) => group.cards).find((card) => card.catalog);
        delete card.catalog;
        card.a = card.a.toUpperCase();
        localStorage.setItem('title-studio-v3', JSON.stringify(saved));
      });
      await page.reload();
      await play.waitFor({ timeout: 60000 });
      assert.match(await play.getAttribute('aria-label'), /CANCIÓN ABIERTA/);
      await media.getByRole('button', { name: /Reproducir cara B/ }).click();
      assert.equal(
        await page.locator('.catalog-player audio').getAttribute('src'),
        'https://api.audius.co/v1/tracks/TEST/stream?preview=true',
      );
      await page.route('https://discogs.example.test/**', async (route) => {
        const url = new URL(route.request().url());
        const image = 'https://i.discogs.com/test.jpg';
        const headers = { 'access-control-allow-origin': '*' };
        if (url.pathname === '/search') {
          assert.equal(url.searchParams.get('seven'), '1');
          await route.fulfill({
            headers,
            json: {
              results: [
                {
                  id: 42,
                  title: 'Vinilo de prueba Discogs',
                  format: ['Vinyl', '7"'],
                  cover_image: image,
                },
                { id: 43, title: 'CD de prueba', format: ['CD'] },
              ],
            },
          });
        } else {
          assert.equal(url.pathname, '/releases/42');
          await route.fulfill({
            headers,
            json: {
              artists: [{ name: 'Artista Discogs (2)' }],
              year: 1979,
              tracklist: [{ type_: 'track', position: 'A', title: 'Cara A Discogs' }],
            },
          });
        }
      });
      await page.route('https://i.discogs.com/**', (route) =>
        route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" fill="teal"/></svg>',
        }),
      );
      await page
        .locator('.icon-rail')
        .getByRole('button', { name: 'Ajustes', exact: true })
        .click();
      await page.getByRole('switch', { name: 'Discogs', exact: true }).check();
      await page.getByLabel('Servicio Discogs').fill('https://discogs.example.test');
      await page.locator('.settings').screenshot({
        path: `.test-artifacts/fuentes-configuracion-${width}.png`,
        animations: 'disabled',
      });
      await page.locator('.icon-rail').getByRole('button', { name: 'Discos', exact: true }).click();
      await page.getByRole('button', { name: 'Añadir disco', exact: true }).click();
      await dialog.getByText('Buscar en catálogos', { exact: true }).click();
      await input.fill('Artista Discogs');
      await dialog.getByRole('button', { name: 'Buscar', exact: true }).click();
      await dialog.getByRole('img', { name: 'Carátula de Vinilo de prueba Discogs' }).waitFor();
      await dialog.getByRole('img', { name: 'Carátula de Sencillo de prueba' }).waitFor();
      assert.equal(await dialog.getByText('CD de prueba').count(), 0);
      await dialog.screenshot({
        path: `.test-artifacts/discogs-${width}.png`,
        animations: 'disabled',
      });
      await dialog.getByRole('button', { name: /Vinilo de prueba Discogs/ }).click();
      await dialog.getByRole('button', { name: 'Usar estas pistas' }).click();
      assert.equal(
        await dialog.getByLabel('Canción A', { exact: true }).inputValue(),
        'Cara A Discogs',
      );
      await page.route('https://discogs.example.test/search?**', (route) =>
        route.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' } }),
      );
      await dialog.getByRole('button', { name: 'Buscar', exact: true }).click();
      await dialog.getByText('Fuentes sin respuesta: Discogs.').waitFor();
      await dialog.getByRole('img', { name: 'Carátula de Sencillo de prueba' }).waitFor();
      assert.deepEqual(errors, [], 'Sin errores en el catálogo abierto');
    } finally {
      await page.close();
    }
  }
  async function checkViewport(width) {
    const start = performance.now();
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      acceptDownloads: true,
      hasTouch: width === 360,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('dialog', (dialog) => dialog.accept());
    try {
      await page.goto('http://127.0.0.1:' + server.address().port);
      const rail = page.locator('.icon-rail');
      const pinch = async (surface, distance) => {
        await surface.evaluate((element, end) => {
          const points = (span) =>
            [0, span].map(
              (offset, identifier) =>
                new Touch({ identifier, target: element, clientX: 90 + offset, clientY: 350 }),
            );
          for (const [type, touches] of [
            ['touchstart', points(50)],
            ['touchmove', points(end)],
            ['touchend', []],
          ]) {
            element.dispatchEvent(
              new TouchEvent(type, { touches, bubbles: true, cancelable: true }),
            );
          }
        }, distance);
      };
      const checkMouseNavigation = async (viewport, selector, property) => {
        await viewport.scrollIntoViewIfNeeded();
        const bounds = await viewport.boundingBox();
        const x = bounds.x + bounds.width / 2;
        const y = bounds.y + Math.min(bounds.height / 2, 245);
        const before = await page
          .locator(selector)
          .evaluate((element, key) => Number(element.style.getPropertyValue(key)), property);
        await page.mouse.move(x, y);
        await page.mouse.wheel(0, -650);
        await page.waitForFunction(
          ([target, key, initial]) =>
            Number(document.querySelector(target).style.getPropertyValue(key)) > initial,
          [selector, property, before],
        );
        const scroll = await viewport.evaluate((el) => el.scrollTop);
        await page.mouse.down({ button: 'middle' });
        await page.mouse.move(x - 70, y - 70, { steps: 4 });
        await page.mouse.up({ button: 'middle' });
        assert.ok(await viewport.evaluate((el, old) => el.scrollTop > old, scroll));
      };
      if (width === 1280) {
        const canvas = page.locator('.canvas');
        const zoom = page.getByLabel('Zoom de composición');
        await zoom.selectOption('0.65');
        await pinch(canvas, 100);
        assert.ok(
          Number(await zoom.inputValue()) > 0.65,
          'El escritorio admite el pellizco táctil',
        );
        await zoom.selectOption('0.65');
        await page.getByRole('button', { name: 'Ampliar composición', exact: true }).click();
        assert.equal(await zoom.inputValue(), '0.75');
        await zoom.selectOption('0.65');
        await page.getByRole('button', { name: 'Insertar discos', exact: true }).click();
        await page.locator('.picker-list input:not(:disabled)').first().check();
        await page.getByRole('button', { name: 'Insertar 1', exact: true }).click();
        await page.getByRole('button', { name: /Añadir hoja/ }).click();
        await page.getByRole('button', { name: /Añadir hoja/ }).click();
        await page.getByRole('button', { name: 'Hoja anterior', exact: true }).click();
        await page.getByRole('button', { name: 'Hoja anterior', exact: true }).click();
        const card = canvas.locator('.positioned-label').first();
        const secondSheet = canvas.locator('.composition-sheet[data-page="1"]');
        const firstSheet = canvas.locator('.composition-sheet[data-page="0"]');
        await card.scrollIntoViewIfNeeded();
        const cardBounds = await card.boundingBox();
        const firstBounds = await firstSheet.boundingBox();
        const secondBounds = await secondSheet.boundingBox();
        const y = cardBounds.y + cardBounds.height / 2;
        await page.mouse.move(cardBounds.x + cardBounds.width / 2, y);
        await page.mouse.down();
        await page.mouse.move(secondBounds.x + secondBounds.width / 2, y, { steps: 6 });
        const ghost = page.locator('.card-drag-ghost');
        await ghost.waitFor();
        const grab = await ghost.evaluate((el) => {
          const style = el.style;
          const position = new DOMMatrix(style.transform);
          return position.m41 + parseFloat(style.getPropertyValue('--grab-x'));
        });
        assert.ok(Math.abs(grab - (secondBounds.x + secondBounds.width / 2)) < 1);
        assert.notEqual(
          await ghost.locator('.card-drag-swing').evaluate((el) => el.style.transform),
          'rotate(0deg)',
        );
        await page.screenshot({ path: '.test-artifacts/composicion-tarjeta-suspendida.png' });
        assert.equal(await secondSheet.locator('.positioned-label').count(), 1);
        assert.ok(await firstSheet.isVisible(), 'El arrastre mantiene estable el grupo visible');
        await page.mouse.move(firstBounds.x + firstBounds.width / 2, y, { steps: 6 });
        assert.equal(await firstSheet.locator('.positioned-label').count(), 1);
        await page.mouse.up();
        await ghost.waitFor({ state: 'detached' });
        await zoom.selectOption('3');
        await card.scrollIntoViewIfNeeded();
        const enlarged = await card.boundingBox();
        const surface = await canvas.boundingBox();
        const dragY = enlarged.y + enlarged.height / 2;
        await page.mouse.move(enlarged.x + enlarged.width / 2, dragY);
        await page.mouse.down();
        await page.mouse.move(Math.min(surface.x + surface.width, 1280) - 8, dragY);
        await secondSheet.locator('.positioned-label').waitFor();
        await page.mouse.up();
        await ghost.waitFor({ state: 'detached' });
        await zoom.selectOption('1');
        await checkMouseNavigation(
          canvas.locator('.composition-viewport'),
          '.composition-pages',
          '--zoom',
        );
        await zoom.selectOption('5');
        const viewport = canvas.locator('.composition-viewport');
        await viewport.scrollIntoViewIfNeeded();
        await viewport.hover();
        await page.mouse.wheel(0, -1800);
        await page.waitForFunction(
          () =>
            document.querySelector('.composition-pages').style.getPropertyValue('--zoom') === '6',
        );
        await card.scrollIntoViewIfNeeded();
        await page.screenshot({
          path: '.test-artifacts/composicion-zoom-600.png',
          style: '.v-snackbar { visibility: hidden }',
        });
      }
      if (width === 360) {
        const canvas = page.locator('.canvas.pinch-surface');
        await canvas.waitFor();
        await page.getByRole('button', { name: 'Insertar discos', exact: true }).click();
        await page.locator('.picker-list input:not(:disabled)').first().check();
        await page.getByRole('button', { name: 'Insertar 1', exact: true }).click();
        await canvas.locator('.positioned-svg svg').first().waitFor();
        assert.equal(await page.getByLabel('Zoom de composición').isVisible(), true);
        await pinch(canvas, 75);
        assert.equal(
          await canvas
            .locator('.composition-pages')
            .evaluate((element) => element.style.getPropertyValue('--zoom').trim()),
          '1.5',
        );
        await pinch(canvas, 300);
        assert.equal(await page.getByLabel('Zoom de composición').inputValue(), '6');
        const viewport = canvas.locator('.composition-viewport');
        const card = viewport.locator('.positioned-label').first();
        await page
          .getByText('Discos añadidos a la composición', { exact: true })
          .waitFor({ state: 'hidden' });
        await card.scrollIntoViewIfNeeded();
        await viewport.evaluate((el) => (el.scrollLeft = 0));
        const { x, y } = await card.evaluate((element) => {
          const viewport = element.closest('.composition-viewport').getBoundingClientRect();
          const card = element.getBoundingClientRect();
          const x = Math.floor(Math.min(viewport.right, card.right, innerWidth) - 12);
          const top = Math.max(0, viewport.top, card.top);
          const bottom = Math.min(innerHeight, viewport.bottom, card.bottom);
          const y = Math.round(top + (bottom - top) / 2);
          const target = document.elementFromPoint(x, y);
          if (target?.closest('.positioned-label') !== element || target.closest('.move-handle')) {
            throw new Error('El gesto debe empezar sobre la tarjeta visible');
          }
          return { x, y };
        });
        const touch = await context.newCDPSession(page);
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x, y }],
        });
        for (const distance of [20, 40, 60, 80, 100]) {
          await touch.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [{ x: x - distance, y }],
          });
          await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
        }
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForFunction(
          () => document.querySelector('.composition-viewport').scrollLeft > 30,
        );
        await card.evaluate((element) => {
          const viewport = element.closest('.composition-viewport');
          const cardBounds = element.getBoundingClientRect();
          const viewportBounds = viewport.getBoundingClientRect();
          viewport.scrollLeft +=
            cardBounds.left + cardBounds.width / 2 - viewportBounds.left - viewportBounds.width / 2;
        });
        await page.screenshot({
          path: '.test-artifacts/composicion-desplazamiento-movil.png',
          style: '.v-snackbar { visibility: hidden }',
        });
        await pinch(canvas, 3);
        assert.equal(
          await canvas
            .locator('.composition-pages')
            .evaluate((element) => element.style.getPropertyValue('--zoom').trim()),
          '0.65',
        );
        const emptySlot = canvas.locator('.empty-slot').first();
        assert.equal(await emptySlot.textContent(), '');
        assert.match(await emptySlot.getAttribute('aria-label'), /Añadir tarjeta/);
        assert.ok(
          await emptySlot.evaluate((slot) => {
            const border = slot.getBoundingClientRect();
            const icon = slot.querySelector('path').getBoundingClientRect();
            return (
              Math.abs((icon.top + icon.bottom - border.top - border.bottom) / 2) < 1 &&
              Math.abs((icon.left + icon.right - border.left - border.right) / 2) < 1
            );
          }),
        );
        await canvas.locator('.composition-pages').screenshot({
          path: '.test-artifacts/huecos-movil.png',
        });
        const reset = page.getByRole('button', { name: 'Restablecer tarjetas', exact: true });
        await reset.click();
        const resetDialog = page.getByRole('dialog').filter({ hasText: 'Restablecer tarjetas' });
        await resetDialog.screenshot({
          path: '.test-artifacts/composicion-restablecer-movil.png',
          animations: 'disabled',
        });
        await resetDialog.getByRole('button', { name: 'Cancelar', exact: true }).click();
        assert.equal(
          await canvas
            .locator('.positioned-svg svg')
            .first()
            .evaluate((svg) => getComputedStyle(svg).overflow),
          'hidden',
        );
        await page
          .locator('.icon-rail')
          .getByRole('button', { name: 'Impresión y salida', exact: true })
          .click();
        const printViewport = page.locator('.print-sheet-viewport');
        const gap = page.getByLabel('Separación · mm');
        const bleedToggle = page.getByRole('checkbox', { name: /Extender fondo 1 mm/ });
        await gap.fill('0');
        await rail.getByRole('button', { name: /Composici[oó]n/ }).click();
        const label = canvas.locator('.positioned-label').first();
        await page.getByLabel('Zoom de composición').selectOption('1.5');
        await label.click();
        await canvas.locator('.composition-hint').click();
        assert.match(await label.getAttribute('class'), /\bselected\b/);
        assert.equal(await label.evaluate((el) => getComputedStyle(el).outlineOffset), '-2px');
        await label.screenshot({ path: '.test-artifacts/seleccion-movil.png' });
        await rail.getByRole('button', { name: 'Impresión y salida', exact: true }).click();
        await gap.fill('3');
        assert.equal(await bleedToggle.isDisabled(), true);
        const marks = printViewport.locator('.print-marks line');
        const edgeOnly = await marks.count();
        await gap.fill('4');
        assert.equal(await bleedToggle.isEnabled(), true);
        assert.ok((await marks.count()) > edgeOnly);
        assert.equal(await printViewport.locator('.print-bleeds rect').count(), 0);
        await bleedToggle.check();
        const bleedRect = printViewport.locator('.print-bleeds rect').first();
        await bleedRect.waitFor();
        const [bleedX, bleedY, bleedWidth, bleedHeight] = await bleedRect.evaluate((el) =>
          ['x', 'y', 'width', 'height'].map((name) => Number(el.getAttribute(name))),
        );
        assert.equal(bleedWidth, 78);
        assert.equal(bleedHeight, 40);
        const mark = printViewport.locator('.print-marks line').first();
        await mark.waitFor({ state: 'attached' });
        const overlay = printViewport.locator('.print-marks');
        assert.ok(await overlay.isVisible());
        assert.equal(await overlay.getAttribute('viewBox'), '0 0 210 297');
        assert.ok(
          await overlay.evaluate((svg) => {
            const matrix = svg.getScreenCTM();
            return Math.abs(svg.getBoundingClientRect().width / 210 - matrix.a) < 0.01;
          }),
        );
        const [pdfX1, pdfY1, pdfX2, pdfY2] = await mark.evaluate((el) =>
          ['x1', 'y1', 'x2', 'y2'].map((attr) => Number(el.getAttribute(attr))),
        );
        const guideToggle = page.getByRole('checkbox', { name: 'Marcas de centrado y corte' });
        await guideToggle.uncheck();
        await mark.waitFor({ state: 'detached' });
        await guideToggle.check();
        await printViewport.locator('.paper-sheet').screenshot({
          path: '.test-artifacts/marcas-y-sangrado-movil.png',
        });
        await pinch(printViewport, 75);
        assert.equal(
          await printViewport
            .locator('.paper-sheet')
            .evaluate((element) => element.style.getPropertyValue('--preview-zoom').trim()),
          '1.5',
        );
        assert.equal(
          await page.getByRole('button', { name: /Imprimir con el navegador/ }).count(),
          0,
        );
        const pdf = page.getByRole('button', { name: /Descargar PDF · 1:1/ });
        const downloadReady = page.waitForEvent('download');
        await pdf.click();
        const download = await downloadReady;
        assert.match(download.suggestedFilename(), /-1a1\.pdf$/);
        const pdfBytes = await readFile(await download.path());
        assert.ok(pdfBytes.subarray(0, 5).equals(Buffer.from('%PDF-')));
        const drawing = pdfCommands(pdfBytes);
        assert.ok(drawing.includes(`${pt(pdfX1)} ${pt(pdfY1)} m\n${pt(pdfX2)} ${pt(pdfY2)} l`));
        assert.ok(drawing.includes(`${pt(bleedX)} ${pt(bleedY)} ${pt(78)} ${pt(bleedHeight)} re`));
        assert.ok(
          drawing.includes(`${pt(bleedX + 1)} ${pt(49.25)} m\n${pt(bleedX + 1)} ${pt(50.75)} l`),
        );
        assert.ok(drawing.includes(`${pt(76)} ${pt(38)} re`));
        assert.ok(drawing.includes('BT\n'), 'El PDF conserva operadores de texto');
        assert.ok(pdfBytes.includes('/FontFile2'), 'Incrusta una fuente TrueType');
        assert.ok(pdfBytes.includes('/ToUnicode'), 'Incluye el mapa de caracteres seleccionables');
        assert.ok(pdfBytes.includes('/PrintScaling /None'));
        const paper = page.getByLabel('Papel', { exact: true });
        const orientation = page.getByLabel('Orientación', { exact: true });
        await paper.selectOption('custom');
        const paperWidth = page.getByLabel('Ancho del papel · mm', { exact: true });
        const paperHeight = page.getByLabel('Alto del papel · mm', { exact: true });
        await paperWidth.fill('180.5');
        await paperWidth.blur();
        await paperHeight.fill('240');
        await paperHeight.blur();
        await orientation.selectOption('landscape');
        assert.equal(await overlay.getAttribute('viewBox'), '0 0 240 180.5');
        await page
          .locator('.print-controls')
          .screenshot({ path: '.test-artifacts/papel-personalizado-movil.png' });
        const customReady = page.waitForEvent('download');
        await pdf.click();
        const customPdf = await customReady;
        const customBytes = await readFile(await customPdf.path());
        assert.ok(customBytes.includes(`/MediaBox [0 0 ${pt(240)} ${pt(180.5)}]`));
        assert.ok(pdfCommands(customBytes).includes(`${pt(76)} ${pt(38)} re`));
        await paperWidth.fill('');
        await paperWidth.blur();
        assert.ok(await pdf.isDisabled());
        await paperWidth.fill('180.5');
        await paperWidth.blur();
        await paper.selectOption('A4');
        await paper.selectOption('custom');
        assert.equal(await paperWidth.inputValue(), '180.5');
        assert.equal(await paperHeight.inputValue(), '240');
        await paper.selectOption('A4');
        await orientation.selectOption('portrait');
        await page
          .locator('.icon-rail')
          .getByRole('button', { name: 'Discos', exact: true })
          .click();
        const table = page.locator('.disc-library');
        const chooser = table.locator('.column-chooser');
        await chooser.getByLabel('Elegir columnas').click();
        const menu = chooser.locator('.column-menu');
        for (const screenWidth of [320, 360]) {
          await page.setViewportSize({ width: screenWidth, height: 900 });
          const [bounds, panel] = await Promise.all([menu.boundingBox(), table.boundingBox()]);
          assert.ok(bounds.x >= panel.x, 'El selector debe quedar dentro del borde izquierdo');
          assert.ok(
            bounds.x + bounds.width <= Math.min(screenWidth, panel.x + panel.width),
            'El selector debe quedar dentro del borde derecho',
          );
        }
        const artist = menu.getByRole('checkbox', { name: 'Artista A', exact: true });
        await artist.uncheck();
        assert.equal(await artist.isChecked(), false);
        await menu.getByRole('button', { name: 'Mostrar todas', exact: true }).click();
        assert.equal(await menu.getByRole('checkbox', { checked: false }).count(), 0);
        await menu.getByRole('button', { name: 'Artistas y canciones', exact: true }).click();
        assert.equal(await menu.getByRole('checkbox', { checked: true }).count(), 4);
        await page.getByText('PDF descargado con medidas 1:1', { exact: true }).waitFor({
          state: 'hidden',
        });
        await page.screenshot({
          path: '.test-artifacts/selector-columnas-movil.png',
          animations: 'disabled',
        });
        await chooser.getByLabel('Elegir columnas').click();
        assert.equal(await menu.isVisible(), false);
      }
      await rail.getByRole('button', { name: 'Ajustes', exact: true }).click();
      const release = page.locator('.settings-release');
      if (width === 360 || width === 1280) {
        const model = page.getByLabel('Modelo de jukebox', { exact: true });
        const cardWidth = page.getByLabel('Ancho de la etiqueta · mm', { exact: true });
        const cardHeight = page.getByLabel('Alto de la etiqueta · mm', { exact: true });
        const manualSize = [await cardWidth.inputValue(), await cardHeight.inputValue()];
        await model.selectOption('1448');
        assert.ok(
          await page
            .getByText('Encaje en este modelo pendiente de verificar.', { exact: false })
            .isVisible(),
        );
        await model.selectOption('1455-D');
        assert.equal(await cardWidth.inputValue(), '80');
        assert.equal(await cardHeight.inputValue(), '25');
        const mask = page.getByRole('radio', { name: 'Trapezoidal', exact: true });
        await mask.check();
        await page.getByRole('button', { name: 'Guardar jukebox' }).click();
        await page
          .locator('.panel.settings')
          .screenshot({ path: `.test-artifacts/rockola-ajustes-${width}.png` });
        await rail.getByRole('button', { name: /Composici[oó]n/ }).click();
        const previousSheet = page.getByRole('button', { name: 'Hoja anterior', exact: true });
        while (await previousSheet.isEnabled()) await previousSheet.click();
        await page.getByLabel('Zoom de composición').selectOption('1.5');
        const shaded = page.locator('.positioned-svg:has([data-holder-shade])').first();
        const warning = shaded.locator('.holder-warning [data-holder-text]').first();
        assert.equal(await warning.getAttribute('fill'), '#a32135');
        assert.match(
          await warning.locator('..').getAttribute('clip-path'),
          /^url\(#holder-window-/,
        );
        assert.equal(
          await shaded.locator('[data-holder-outline]').getAttribute('stroke'),
          '#dc7a24',
        );
        assert.equal(
          await shaded.locator('[data-holder-outline]').getAttribute('stroke-width'),
          '1',
        );
        assert.equal(await shaded.locator('[data-card-edge]').count(), 1);
        const label = shaded.locator('..');
        await label.click();
        await label.getByRole('button', { name: 'Estilo de tarjeta' }).click();
        const size = page.getByLabel('Tamaño canciones', { exact: true });
        const reset = page.getByRole('button', {
          name: 'Restablecer tamaño de canciones de la plantilla',
        });
        const baseSize = await size.inputValue();
        await size.fill('43');
        await size.press('Tab');
        assert.ok(await reset.isEnabled());
        await page.getByRole('button', { name: 'Guardar estilo', exact: true }).last().click();
        await shaded
          .locator('[data-holder-alert][visibility="visible"]')
          .waitFor({ state: 'attached' });
        await shaded.screenshot({ path: `.test-artifacts/rockola-composicion-${width}.png` });
        await label.click();
        await label.getByRole('button', { name: 'Estilo de tarjeta' }).click();
        await reset.click();
        assert.equal(await size.inputValue(), baseSize);
        assert.ok(await reset.isDisabled());
        await page.getByRole('button', { name: 'Guardar estilo', exact: true }).last().click();
        await rail.getByRole('button', { name: 'Impresión y salida', exact: true }).click();
        assert.equal(await page.getByLabel('Ancho · mm', { exact: true }).count(), 0);
        assert.equal(await page.getByLabel('Alto · mm', { exact: true }).count(), 0);
        const complete = page.locator('.print-preview-card').first();
        assert.equal(await complete.locator('[data-holder-outline]').count(), 1);
        assert.equal(
          await complete.locator('[data-card-edge], [data-holder-alert], .holder-warning').count(),
          0,
        );
        await complete.screenshot({ path: `.test-artifacts/rockola-impresion-${width}.png` });
        assert.deepEqual(
          await complete.evaluate(async (card) => {
            const svg = card.querySelector('svg');
            const url = URL.createObjectURL(new Blob([svg.outerHTML], { type: 'image/svg+xml' }));
            try {
              const image = new Image();
              image.src = url;
              await image.decode();
              const canvas = document.createElement('canvas');
              canvas.width = 300;
              canvas.height = 94;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(image, 0, 0, 300, 94);
              return [
                ctx.getImageData(2, 2, 1, 1).data[3],
                ctx.getImageData(150, 47, 1, 1).data[3],
              ];
            } finally {
              URL.revokeObjectURL(url);
            }
          }),
          [255, 255],
        );
        const gap = page.getByLabel('Separación · mm');
        const previousGap = await gap.inputValue();
        await gap.fill('0');
        const cutY = Number(await page.getByLabel('Margen · mm').inputValue()) + 25;
        const cross = page.locator(
          `.print-marks line[x1="103.75"][x2="106.25"][y1="${cutY}"][y2="${cutY}"]`,
        );
        await cross.waitFor({ state: 'attached' });
        const guides = page.getByRole('checkbox', { name: 'Marcas de centrado y corte' });
        await guides.uncheck();
        assert.equal(await cross.count(), 1);
        const crosses = page.getByRole('checkbox', { name: 'Crucetas', exact: true });
        await crosses.uncheck();
        assert.equal(await cross.count(), 0);
        await crosses.check();
        await guides.check();
        await page.locator('.paper-sheet').screenshot({
          path: `.test-artifacts/crucetas-impresion-${width}.png`,
        });
        if (width === 1280) {
          await crosses.scrollIntoViewIfNeeded();
          await page.screenshot({
            path: '.test-artifacts/crucetas-controles-impresion.png',
            style: '.v-snackbar { visibility: hidden }',
          });
        }
        if (width === 360) {
          const downloaded = page.waitForEvent('download');
          await page.getByRole('button', { name: /Descargar PDF · 1:1/ }).click();
          const pdf = await downloaded;
          const bytes = await readFile(await pdf.path());
          const drawing = pdfCommands(bytes);
          assert.ok(drawing.includes(`${pt(80)} ${pt(25)} re`));
          assert.ok(drawing.includes(`${pt(103.75)} ${pt(cutY)} m\n${pt(106.25)} ${pt(cutY)} l`));
          assert.ok(!drawing.includes('0.862745 0.478431 0.141176'));
          await writeFile('.test-artifacts/rockola-impresion.pdf', bytes);
        } else {
          const viewport = page.locator('.print-sheet-viewport');
          await checkMouseNavigation(viewport, '.paper-sheet', '--preview-zoom');
          const previewZoom = () =>
            viewport
              .locator('.paper-sheet')
              .evaluate((sheet) => Number(sheet.style.getPropertyValue('--preview-zoom')));
          const beforePinch = await previewZoom();
          await pinch(viewport, 25);
          assert.ok((await previewZoom()) < beforePinch);
        }
        await gap.fill(previousGap);
        await rail.getByRole('button', { name: 'Ajustes', exact: true }).click();
        await page.getByRole('radio', { name: 'Sin máscara', exact: true }).check();
        await model.selectOption('');
        await cardWidth.fill(manualSize[0]);
        await cardHeight.fill(manualSize[1]);
        await page.getByRole('button', { name: 'Guardar jukebox' }).click();
      }
      const { version } = JSON.parse(await readFile('package.json', 'utf8'));
      assert.equal(
        await release.getByRole('heading', { name: 'Versión ' + version, exact: true }).count(),
        1,
      );
      await release.getByText('Cambios recientes', { exact: true }).click();
      assert.ok(await release.locator('li').first().isVisible());
      await release.getByText('Ver historial completo', { exact: true }).click();
      assert.equal(await release.getByRole('heading', { name: /7\.0\.1 ·/ }).count(), 1);
      await release.getByText('Ver historial completo', { exact: true }).click();
      if (width === 360)
        await release.screenshot({
          path: '.test-artifacts/version-movil.png',
          animations: 'disabled',
        });
      await page
        .locator('.icon-rail')
        .getByRole('button', { name: 'Diseños y plantillas', exact: true })
        .click();
      const entries = page.locator('.template-entry');
      const editButtons = entries.locator('.template-actions button[title="Editar plantilla"]');
      assert.equal(
        await editButtons.count(),
        await entries.count(),
        'Todas las plantillas tienen lápiz',
      );

      // Integradas y propias deben abrir el mismo editor visual, con el diseño cargado.
      const builtinNames = [
        'Ribbon No. 45',
        'Pincel · El Río',
        'Artista en negativo',
        'Typewriter',
        'Sello Rock',
      ];
      const styleModal = page.locator('.style-modal:visible');
      await page.getByRole('button', { name: 'Valores de plantilla Ribbon No. 45' }).click();
      const styleTitle = styleModal.getByRole('heading', {
        name: 'Estilo del diseño',
        exact: true,
      });
      await styleTitle.waitFor();
      assert.ok(
        await styleTitle.evaluate(
          (node) => node.offsetHeight <= parseFloat(getComputedStyle(node).lineHeight) + 1,
        ),
      );
      const styleHeader = styleModal.locator('.dialog-heading');
      const styleClose = styleModal.getByRole('button', { name: 'Cerrar estilos', exact: true });
      const headerPositions = await Promise.all([
        styleClose.boundingBox(),
        styleTitle.boundingBox(),
        styleHeader.boundingBox(),
      ]);
      assert.ok(
        headerPositions[0].x < headerPositions[1].x,
        'Cerrar queda a la izquierda del título',
      );
      assert.ok(
        Math.abs(
          headerPositions[1].x +
            headerPositions[1].width / 2 -
            headerPositions[2].x -
            headerPositions[2].width / 2,
        ) < 3,
        'El título queda centrado en el modal',
      );
      const chooseStyleFont = async (label, name) => {
        const picker = styleModal.locator('.font-picker').filter({ hasText: label });
        await picker.locator('summary').click();
        await picker.getByRole('button', { name }).click();
      };
      if (width === 360) {
        await chooseStyleFont('Fuente canciones', /Monoespaciada/);
        assert.equal(
          await styleModal
            .locator('.custom-style-preview svg text')
            .first()
            .getAttribute('font-family'),
          'monospace',
        );
      }
      await styleModal.getByRole('button', { name: 'Cerrar estilos' }).click();
      await styleModal.waitFor({ state: 'hidden' });
      if (width === 360) {
        await page
          .getByRole('button', { name: 'Editar plantilla Studio Lines', exact: true })
          .click();
        const linesEditor = page.locator('.template-designer:visible');
        const drawing = page.locator('.designer-drawing:visible');
        const artistLayer = drawing.locator('text').filter({ hasText: 'Artista A / Artista B' });
        const background = drawing.locator('[data-text-background]');
        await background.waitFor();
        assert.equal(await background.getAttribute('fill'), '#fffdf4');
        assert.ok(
          await artistLayer.evaluate((text) => {
            const background = text.previousElementSibling;
            const box = background.getBBox();
            const line = background.parentElement.parentElement.querySelector('image');
            return (
              Math.abs(box.x + box.width / 2 - Number(text.getAttribute('x'))) < 0.01 &&
              box.width >= text.getComputedTextLength() &&
              Boolean(line?.compareDocumentPosition(background) & Node.DOCUMENT_POSITION_FOLLOWING)
            );
          }),
        );
        await linesEditor.getByRole('button', { name: 'Artista central', exact: true }).click();
        const heightField = linesEditor.getByLabel('Alto', { exact: true });
        await heightField.fill('1');
        await heightField.press('Tab');
        assert.ok(Number(await background.getAttribute('y')) < 0);
        assert.ok(Number(await background.getAttribute('height')) > 4);
        await drawing.screenshot({ path: '.test-artifacts/fondo-artista-movil.png' });
        await linesEditor
          .getByRole('button', { name: 'Cerrar editor de plantilla', exact: true })
          .click();
        await drawing.waitFor({ state: 'detached' });
        const ribbon = page.getByRole('button', { name: 'Valores de plantilla Ribbon No. 45' });
        const editableRibbon = await page.evaluate(() => {
          const tools = globalThis.StudioTemplateTools;
          const template = tools.fromBuiltinSvg(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 150"><path d="M6 58L20 75L6 92H294L280 75L294 58Z" fill="#004400"/><text data-disc-field="artist" data-disc-width="290" x="150" y="75" text-anchor="middle" fill="#ffffff" font-size="19">Artista</text></svg>',
            { paper: '#ffffff', graphicsInk: '#004400', artistInk: 'auto' },
          );
          const card = { ...template, customDesign: template.design, artist: 'Artista' };
          const artist = template.design.elements.find((layer) => layer.field === 'artist');
          const draw = (background, ink) => {
            card.graphicsInk = background;
            card.artistInk = ink;
            const svg = tools.render(
              card,
              { width: 76, height: 38 },
              {
                fit: (text) => ({ text, width: 50 }),
              },
            );
            const text = new DOMParser()
              .parseFromString(svg, 'image/svg+xml')
              .querySelector('text');
            return [tools.textBackdrop(artist, card), text.getAttribute('fill')];
          };
          return [
            draw('#ff8000', 'auto'),
            draw('#ed649e', 'auto'),
            draw('#f9c1d8', 'auto'),
            draw('#ffff00', 'auto'),
            draw('#ff8000', '#123456'),
          ];
        });
        assert.deepEqual(editableRibbon, [
          ['#ff8000', '#ffffff'],
          ['#ed649e', '#ffffff'],
          ['#f9c1d8', '#000000'],
          ['#ffff00', '#0000ff'],
          ['#ff8000', '#123456'],
        ]);
        await ribbon.click();
        const chooseColor = async (label, choice) => {
          await styleModal.getByRole('button', { name: label, exact: true }).click();
          await page
            .getByRole('region', { name: 'Selector de ' + label, exact: true })
            .getByRole('button', { name: choice })
            .click();
        };
        const preview = styleModal.locator('.custom-style-preview svg');
        const song = preview.locator('text').first();
        const artist = preview.locator('text').filter({ hasText: /Elvis Presley/i });
        await chooseColor('Color canciones', 'Usar Automático');
        await chooseColor('Color artista', 'Usar Automático');
        const songInk = await song.getAttribute('fill');
        const artistInk = await artist.getAttribute('fill');
        await chooseColor('Color del papel', 'Usar Negro #000000');
        assert.notEqual(await song.getAttribute('fill'), songInk);
        assert.equal(await song.getAttribute('fill'), '#ffffff');
        assert.equal(await artist.getAttribute('fill'), artistInk);
        await chooseColor('Color de elementos gráficos', 'Usar Amarillo #FFFF00');
        assert.notEqual(await artist.getAttribute('fill'), artistInk);
        assert.equal(await artist.getAttribute('fill'), '#0000ff');
        await styleModal
          .getByRole('button', { name: 'Color de elementos gráficos', exact: true })
          .click();
        const swatches = page.locator('.color-popover:visible');
        const pink = swatches.getByRole('button', { name: 'Usar Rosa #FF69B4', exact: true });
        const yellow = swatches.getByRole('button', { name: 'Usar Amarillo #FFFF00', exact: true });
        const orange = swatches.getByRole('button', { name: 'Usar Naranja #FF8000', exact: true });
        const textColor = (swatch) =>
          swatch.locator('span').evaluate((el) => getComputedStyle(el).color);
        assert.equal(await textColor(pink), 'rgb(255, 255, 255)');
        assert.equal(await textColor(yellow), 'rgb(0, 0, 255)');
        assert.equal(await textColor(orange), 'rgb(255, 255, 255)');
        await orange.click();
        assert.equal(await artist.getAttribute('fill'), '#ffffff');
        await swatches.waitFor({ state: 'hidden' });
        await preview.screenshot({ path: '.test-artifacts/tinta-naranja-movil.png' });
        await chooseColor('Color de elementos gráficos', 'Usar Rosa #FF69B4');
        assert.equal(await artist.getAttribute('fill'), '#ffffff');
        await swatches.waitFor({ state: 'hidden' });
        await preview.screenshot({ path: '.test-artifacts/tinta-rosa-intenso-movil.png' });
        const chooseCustomBackground = async (label, hex) => {
          const palette = page.locator('.color-popover:visible');
          await styleModal.getByRole('button', { name: label, exact: true }).click();
          await palette.getByRole('button', { name: 'Personalizar color…' }).click();
          await page.getByRole('textbox', { name: 'Hexadecimal de ' + label }).fill(hex);
          await page.getByRole('button', { name: 'Guardar color', exact: true }).click();
          await palette.getByRole('button', { name: new RegExp('Usar Custom .*' + hex) }).click();
        };
        await chooseCustomBackground('Color del papel', '#ED649E');
        await chooseCustomBackground('Color de elementos gráficos', '#F9C1D8');
        assert.equal(await song.getAttribute('fill'), '#ffffff');
        assert.equal(await artist.getAttribute('fill'), '#000000');
        await page.locator('.color-popover:visible').waitFor({ state: 'hidden' });
        await styleModal.screenshot({
          path: '.test-artifacts/tinta-rosa-movil.png',
          animations: 'disabled',
        });
        await styleModal.getByRole('button', { name: 'Guardar estilo' }).click();
        await styleModal.waitFor({ state: 'hidden' });
        await page.reload();
        await ribbon.click();
        await styleModal.getByRole('button', { name: 'Color canciones' }).click();
        const automatic = page
          .locator('.color-popover:visible')
          .getByRole('button', { name: 'Usar Automático' });
        await automatic.waitFor();
        assert.equal(await automatic.getAttribute('aria-pressed'), 'true');
        await automatic.hover();
        await page.screenshot({
          path: '.test-artifacts/tinta-automatica-movil.png',
          animations: 'disabled',
        });
        await automatic.click();
        await styleModal.getByRole('button', { name: 'Cerrar estilos' }).click();
        await styleModal.waitFor({ state: 'hidden' });
        // Las demás pruebas parten del catálogo original.
        await page.evaluate(() => localStorage.clear());
        await page.reload();
        await page
          .locator('.icon-rail')
          .getByRole('button', { name: 'Diseños y plantillas', exact: true })
          .click();
      }
      for (const name of builtinNames) {
        await page.getByRole('button', { name: 'Editar plantilla ' + name, exact: true }).click();
        const visual = page.locator('.template-designer');
        await visual.waitFor();
        assert.equal(
          await visual.getByLabel('Nombre', { exact: true }).inputValue(),
          name + ' (copia)',
        );
        assert.ok((await visual.locator('.designer-layers li').count()) >= 6);
        assert.equal(await visual.getByLabel('Contenido', { exact: true }).inputValue(), 'a');
        assert.ok((await visual.locator('.designer-drawing svg text').count()) >= 6);
        assert.ok(
          (await visual
            .locator('.designer-drawing svg image, .designer-drawing svg g rect')
            .count()) > 0,
        );
        if (name === 'Ribbon No. 45') {
          if (width === 360) {
            const frame = visual.locator('.designer-selection');
            const box = () =>
              frame.evaluate((el) => ({
                left: parseFloat(el.style.left),
                width: parseFloat(el.style.width),
              }));
            const sample = visual.getByLabel('Texto de prueba');
            const alignment = visual.getByLabel('Alineación');
            for (const name of ['left', 'center', 'right']) {
              await alignment.selectOption(name);
              const short = await box();
              await sample.selectOption('long');
              const long = await box();
              assert.deepEqual(long, short);
              await sample.selectOption('sample');
            }
            await alignment.selectOption('center');
            await visual.locator('.designer-stage-shell').screenshot({
              path: '.test-artifacts/marco-texto-movil.png',
              animations: 'disabled',
            });
          }
          if (width === 1280) {
            const stage = visual.locator('.designer-stage');
            await stage.scrollIntoViewIfNeeded();
            const bounds = await stage.boundingBox();
            const glyph = await stage.locator('text[data-text-layer]').first().boundingBox();
            await page.mouse.move(glyph.x + glyph.width / 2, glyph.y + glyph.height / 2);
            await page.mouse.down();
            await page.mouse.move(bounds.x + 1, bounds.y + 1, { steps: 4 });
            await page.mouse.up();
            const x = visual.getByLabel('X', { exact: true });
            const y = visual.getByLabel('Y', { exact: true });
            assert.equal(await x.inputValue(), '0');
            assert.equal(await y.inputValue(), '0');
            await page.keyboard.press('ArrowRight');
            await page.keyboard.press('ArrowDown');
            assert.equal(await x.inputValue(), '1');
            assert.equal(await y.inputValue(), '1');
            const handle = stage.locator('.designer-resize');
            const stop = await handle.boundingBox();
            const oldWidth = await stage
              .locator('.designer-selection')
              .evaluate((node) => parseFloat(node.style.width));
            await page.mouse.move(stop.x + stop.width / 2, stop.y + stop.height / 2);
            await page.mouse.down();
            await page.mouse.move(stop.x + stop.width / 2 + 25, stop.y + stop.height / 2 + 12);
            assert.ok(
              await stage
                .locator('.designer-selection')
                .evaluate((node, previous) => parseFloat(node.style.width) > previous, oldWidth),
            );
            await page.mouse.up();
            await visual.screenshot({
              path: '.test-artifacts/editor-mm-1280.png',
              animations: 'disabled',
            });
          }
          const background = await visual
            .locator('.designer-drawing > svg > rect')
            .getAttribute('fill');
          await visual.getByRole('button', { name: 'Artista central', exact: true }).click();
          await visual.getByRole('button', { name: 'Tinta', exact: true }).click();
          const palette = page.locator('.color-popover:visible');
          await palette.locator('.color-choice').first().waitFor();
          // La animación del menú escala sus medidas hasta que termina.
          await palette.locator('.color-choice').first().hover();
          assert.equal(
            await palette.locator('.color-choice > span').filter({ hasNotText: 'Custom' }).count(),
            17,
          );
          await palette.getByRole('button', { name: 'Usar Rojo #FF0000', exact: true }).waitFor();
          const paperRow = palette.locator('.color-row').nth(1);
          assert.ok((await paperRow.innerText()).includes('Papel actual'));
          assert.ok((await paperRow.innerText()).includes(background.toUpperCase()));
          const colorControls = await visual.locator('.designer-color-row').evaluateAll((rows) =>
            rows.map((row) =>
              Array.from(row.querySelectorAll('select, .color-trigger'), (control) => {
                const rect = control.getBoundingClientRect();
                return {
                  left: rect.left,
                  width: rect.width,
                  height: rect.height,
                  center: rect.top + rect.height / 2,
                };
              }),
            ),
          );
          assert.equal(colorControls.length, 2);
          for (const [select, picker] of colorControls) {
            assert.ok(Math.abs(select.height - 42) < 0.1 && Math.abs(picker.height - 42) < 0.1);
            assert.ok(Math.abs(select.center - picker.center) < 1 && select.left < picker.left);
          }
          assert.equal(colorControls[0][1].left, colorControls[1][1].left);
          assert.equal(colorControls[0][1].width, colorControls[1][1].width);
          const inkLink = visual.getByRole('combobox', { name: 'Vincular tinta con', exact: true });
          const backgroundLink = visual.getByRole('combobox', {
            name: 'Vincular fondo con',
            exact: true,
          });
          assert.deepEqual(await inkLink.locator('option').allTextContents(), [
            'Color de canción',
            'Color de artista',
            'Color de elementos',
            'Color de papel',
            'Color propio',
          ]);
          assert.deepEqual(
            await backgroundLink.locator('option').allTextContents(),
            await inkLink.locator('option').allTextContents(),
          );
          assert.equal(await backgroundLink.inputValue(), 'fixed');
          const colorRows = await palette.locator('.color-row').evaluateAll((nodes) =>
            nodes.map((node) => {
              const rect = node.getBoundingClientRect();
              return {
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                text: node.textContent,
              };
            }),
          );
          assert.ok(
            colorRows.every(
              (row) => row.height === 40 && Math.abs(row.left - colorRows[0].left) < 1,
            ),
            'Un color por fila',
          );
          assert.ok(colorRows[2].text.includes('Automático'));
          assert.ok(colorRows[8].text.includes('Rojo') && colorRows[8].text.includes('#FF0000'));
          await palette.screenshot({ path: '.test-artifacts/palette-rows-' + width + '.png' });
          assert.equal(
            await palette.locator('input').count(),
            0,
            'La paleta rápida no tiene campos de edición',
          );
          assert.ok(
            (await palette.locator('.color-choice').first().innerText()).includes('Transparente'),
          );
          assert.equal(
            await palette.locator('.color-swatches > :last-child').innerText(),
            'Personalizar color…',
          );
          await palette.getByRole('button', { name: 'Personalizar color…', exact: true }).click();
          const customColor = page.locator('.color-custom-modal:visible');
          await customColor.waitFor();
          const beforeColor = await visual
            .locator('.designer-drawing svg text')
            .filter({ hasText: 'Artista A / Artista B' })
            .getAttribute('fill');
          await customColor.getByLabel('Hexadecimal de Tinta', { exact: true }).fill('#123abc');
          await customColor.getByRole('button', { name: 'Cancelar', exact: true }).click();
          await customColor.waitFor({ state: 'hidden' });
          assert.equal(
            await visual
              .locator('.designer-drawing svg text')
              .filter({ hasText: 'Artista A / Artista B' })
              .getAttribute('fill'),
            beforeColor,
          );
          await visual.getByRole('button', { name: 'Tinta', exact: true }).click();
          await palette.getByRole('button', { name: 'Personalizar color…', exact: true }).click();
          await customColor.waitFor();
          // La rueda y las acciones deben caber juntas incluso con poca altura útil.
          await page.setViewportSize({ width, height: 560 });
          await customColor.getByLabel('Hexadecimal de Tinta', { exact: true }).click();
          await page.waitForFunction(() => {
            const input = document.querySelector('.color-custom-modal input[type="text"]');
            return input && Math.abs(input.getBoundingClientRect().height - 42) < 0.01;
          });
          const compactLayout = await customColor.evaluate((node) => {
            const bounds = node.getBoundingClientRect();
            const controls = Array.from(
              node.querySelectorAll(
                '.color-custom-value input, .color-custom-value button, .color-sample',
              ),
            ).map((control) => {
              const r = control.getBoundingClientRect();
              return {
                width: r.width,
                height: r.height,
                center: r.top + r.height / 2,
                left: r.left,
                right: r.right,
              };
            });
            const wheel = node.querySelector('.color-wheel').getBoundingClientRect();
            return {
              left: bounds.left,
              right: bounds.right,
              top: bounds.top,
              bottom: bounds.bottom,
              overflow: node.scrollWidth - node.clientWidth,
              controls,
              wheelTop: wheel.top,
              wheelBottom: wheel.bottom,
            };
          });
          // Las animaciones pueden dejar diferencias de milésimas de píxel.
          const near42 = (value) => Math.abs(value - 42) < 0.1;
          assert.ok(
            compactLayout.left >= 0 &&
              compactLayout.right <= width + 1 &&
              compactLayout.top >= 0 &&
              compactLayout.bottom <= 560,
            'Modal completo en pantalla',
          );
          assert.ok(compactLayout.overflow <= 1, 'Sin desbordamiento horizontal');
          assert.ok(
            compactLayout.controls.every(
              (control) =>
                near42(control.height) &&
                Math.abs(control.center - compactLayout.controls[0].center) < 1,
            ),
            'Muestra, campo e iconos alineados',
          );
          assert.ok(
            compactLayout.controls.slice(2).every((control) => near42(control.width)),
            'Iconos homogéneos',
          );
          assert.ok(
            compactLayout.wheelTop >= compactLayout.top &&
              compactLayout.wheelBottom <= compactLayout.bottom,
            'Rueda completa',
          );
          await customColor.screenshot({ path: '.test-artifacts/compact-color-' + width + '.png' });
          const wheel = customColor.getByRole('group', { name: 'Rueda cromática', exact: true });
          await wheel.click({ position: { x: 150, y: 80 } });
          assert.match(
            await customColor.getByLabel('Hexadecimal de Tinta', { exact: true }).inputValue(),
            /^#[0-9a-f]{6}$/i,
          );
          await customColor.getByLabel('Hexadecimal de Tinta', { exact: true }).fill('#ab12cd');
          await customColor.getByRole('button', { name: 'Guardar color', exact: true }).click();
          await customColor.waitFor({ state: 'hidden' });
          await page.setViewportSize({ width, height: 900 });

          // Guardar añade al final, pero no cambia aún el color del artista.
          await palette
            .getByRole('button', { name: 'Usar Custom 1 #AB12CD', exact: true })
            .waitFor();
          assert.equal(
            await visual
              .locator('.designer-drawing svg text')
              .filter({ hasText: 'Artista A / Artista B' })
              .getAttribute('fill'),
            beforeColor,
          );
          await palette.getByRole('button', { name: 'Personalizar color…', exact: true }).click();
          await customColor.getByLabel('Hexadecimal de Tinta', { exact: true }).fill('#12abcd');
          await customColor.getByRole('button', { name: 'Guardar color', exact: true }).click();
          await customColor.waitFor({ state: 'hidden' });
          const customNames = await palette
            .locator('.color-choice')
            .filter({ hasText: 'Custom' })
            .allTextContents();
          assert.equal(customNames.length, 2);
          assert.ok(customNames[0].includes('Custom 1') && customNames[1].includes('Custom 2'));
          assert.ok(customNames[0].includes('#AB12CD') && customNames[1].includes('#12ABCD'));
          await palette.getByRole('button', { name: 'Usar Custom 1 #AB12CD', exact: true }).click();
          await visual.getByRole('button', { name: 'Tinta', exact: true }).click();
          await palette
            .getByRole('button', { name: 'Eliminar color #AB12CD', exact: true })
            .click();
          await palette
            .getByRole('button', { name: 'Usar Custom 1 #AB12CD', exact: true })
            .waitFor({ state: 'detached' });
          assert.equal(
            await visual
              .locator('.designer-drawing svg text')
              .filter({ hasText: 'Artista A / Artista B' })
              .getAttribute('fill'),
            '#ab12cd',
          );
          // Volver a crear el eliminado lo sitúa detrás del resto de Custom.
          await palette.getByRole('button', { name: 'Personalizar color…', exact: true }).click();
          await customColor.getByLabel('Hexadecimal de Tinta', { exact: true }).fill('#ab12cd');
          await customColor.getByRole('button', { name: 'Guardar color', exact: true }).click();
          await customColor.waitFor({ state: 'hidden' });
          const recreated = await palette
            .locator('.color-choice')
            .filter({ hasText: 'Custom' })
            .allTextContents();
          assert.ok(recreated[0].includes('#12ABCD') && recreated[1].includes('#AB12CD'));
          assert.ok(recreated[0].includes('Custom 1') && recreated[1].includes('Custom 2'));
          await palette.getByRole('button', { name: 'Usar Custom 2 #AB12CD', exact: true }).click();
          await palette.waitFor({ state: 'hidden' });
          await visual.getByRole('button', { name: 'Papel', exact: true }).click();
          await palette
            .getByRole('button', { name: 'Usar Custom 2 #AB12CD', exact: true })
            .waitFor();
          await page.keyboard.press('Escape');
          await palette.waitFor({ state: 'hidden' });
          // El fondo de cada texto es independiente de la tinta y del papel.
          await visual.getByRole('button', { name: 'Fondo', exact: true }).click();
          await palette.getByRole('button', { name: 'Usar Rojo #FF0000', exact: true }).click();
          assert.equal(
            await visual.locator('[data-text-background]').getAttribute('fill'),
            '#ff0000',
          );
          await palette.waitFor({ state: 'hidden' });
          await visual.getByRole('button', { name: 'Fondo', exact: true }).click();
          await palette
            .getByRole('button', { name: 'Usar Transparente #00000000', exact: true })
            .click();
          await visual.locator('[data-text-background]').waitFor({ state: 'detached' });
          const savedColor = await page.evaluate(
            () => JSON.parse(localStorage.getItem('title-studio-v3')).settings.colorPalette,
          );
          assert.ok(savedColor.includes('#ab12cd'));
          assert.equal(
            await visual.locator('.designer-drawing > svg > rect').getAttribute('fill'),
            background,
          );
          assert.equal(
            await visual
              .locator('.designer-drawing svg text')
              .filter({ hasText: 'Artista A / Artista B' })
              .getAttribute('fill'),
            '#ab12cd',
          );
          // Al cambiar el papel, el acceso directo se actualiza en otro selector.
          await palette.waitFor({ state: 'hidden' });
          await visual.getByRole('button', { name: 'Papel', exact: true }).click();
          await palette.getByRole('button', { name: 'Usar Azul #0000FF', exact: true }).click();
          await palette.waitFor({ state: 'hidden' });
          await visual.getByRole('button', { name: 'Tinta', exact: true }).click();
          const previousInkRole = await inkLink.inputValue();
          await palette
            .getByRole('button', { name: 'Vincular a Papel actual #0000FF', exact: true })
            .click();
          assert.equal(await inkLink.inputValue(), 'paper');
          assert.equal(
            await visual
              .locator('.designer-drawing svg text')
              .filter({ hasText: 'Artista A / Artista B' })
              .getAttribute('fill'),
            '#0000ff',
          );
          await palette.waitFor({ state: 'hidden' });
          await inkLink.selectOption(previousInkRole);
          await visual.getByRole('button', { name: 'Tinta', exact: true }).click();
          await palette.getByRole('button', { name: 'Usar Custom 2 #AB12CD', exact: true }).click();
          await palette.waitFor({ state: 'hidden' });
          await visual.getByRole('button', { name: 'Fondo', exact: true }).click();
          await palette
            .getByRole('button', { name: 'Vincular a Papel actual #0000FF', exact: true })
            .click();
          assert.equal(await backgroundLink.inputValue(), 'paper');
          assert.equal(
            await visual.locator('[data-text-background]').getAttribute('fill'),
            '#0000ff',
          );
          await visual.getByRole('button', { name: 'Fondo', exact: true }).click();
          await palette.getByRole('button', { name: 'Usar Rojo #FF0000', exact: true }).click();
          assert.equal(
            await visual.locator('[data-text-background]').getAttribute('fill'),
            '#ff0000',
          );
          assert.equal(
            await visual.locator('.designer-drawing > svg > rect').getAttribute('fill'),
            '#ff0000',
          );
          await backgroundLink.selectOption('fixed');
          await visual.locator('[data-text-background]').waitFor({ state: 'detached' });
          await page.screenshot({
            path: '.test-artifacts/integrated-editor-' + width + '.png',
            fullPage: true,
          });
        }
        await visual
          .getByRole('button', { name: 'Cerrar editor de plantilla', exact: true })
          .click();
        await visual.waitFor({ state: 'detached' });
      }
      const create = page
        .locator('.page-actions')
        .getByRole('button', { name: 'Crear plantilla', exact: true });
      await create.click();
      const editor = page.locator('.template-designer');
      await editor.waitFor();
      await editor.getByLabel('Nombre', { exact: true }).fill('Plantilla navegador ' + width);
      assert.equal(await editor.locator('.designer-layers li').count(), 3);
      if (width === 360) {
        const scroll = editor.locator('.designer-content');
        const close = editor.getByRole('button', { name: 'Cerrar editor de plantilla' });
        const save = editor.getByRole('button', { name: 'Guardar plantilla', exact: true });
        await close.hover();
        const bounds = async () => ({
          top: (await close.boundingBox()).y,
          bottom: (await save.boundingBox()).y,
        });
        const before = await bounds();
        await scroll.evaluate((node) => (node.scrollTop = node.scrollHeight));
        await page.waitForFunction(
          () => document.querySelector('.designer-content').scrollTop > 100,
        );
        const after = await bounds();
        assert.ok(Math.abs(before.top - after.top) < 1, JSON.stringify({ before, after }));
        assert.ok(Math.abs(before.bottom - after.bottom) < 1, JSON.stringify({ before, after }));
        assert.equal(Math.round((await save.boundingBox()).width), 30);
        assert.ok(await save.locator('span').isVisible());
        assert.equal(Math.round(before.top), Math.round(before.bottom));
        assert.ok(await editor.locator('.designer-cancel').isHidden());
        await scroll.evaluate((node) => (node.scrollTop = 0));
      }
      // Carga real de las fuentes locales y elección con muestra en el selector compartido.
      const loaded = await page.evaluate(async () => {
        const families = ['Courier Prime', 'Cutive Mono', 'Special Elite', 'IBM Plex Mono'];
        return Promise.all(
          families.map(async (family) => {
            const faces = await document.fonts.load('20px "' + family + '"', 'ÁÉÍÓÚ ñ 45 RPM');
            return {
              family,
              loaded: faces.length > 0 && faces.every((face) => face.status === 'loaded'),
            };
          }),
        );
      });
      assert.ok(
        loaded.every((font) => font.loaded),
        'Fuentes reales cargadas, sin sustitución',
      );
      await editor.locator('.font-picker summary').click();
      const fontSearch = editor.getByRole('searchbox', {
        name: 'Buscar Fuente de la capa',
        exact: true,
      });
      const firstFamilies = await editor.locator('.font-options button small').allTextContents();
      assert.deepEqual(
        firstFamilies.slice(0, 4).map((text) => text.split(' · ')[0]),
        ['Courier Prime', 'Cutive Mono', 'Special Elite', 'IBM Plex Mono'],
      );
      await fontSearch.fill('typewriter');
      await page.waitForFunction(() => {
        const editor = document.querySelector('.template-designer');
        return editor.querySelectorAll('.font-options button').length === 5;
      });
      assert.equal(await editor.locator('.font-options button').count(), 5);
      await fontSearch.fill('maquina');
      await page.waitForFunction(() => {
        const editor = document.querySelector('.template-designer');
        return editor.querySelectorAll('.font-options button').length === 5;
      });
      assert.equal(await editor.locator('.font-options button').count(), 5);
      await fontSearch.fill('sin coincidencias');
      await editor.getByText('No hay fuentes con ese nombre.', { exact: true }).waitFor();
      assert.ok(
        await editor.getByText('No hay fuentes con ese nombre.', { exact: true }).isVisible(),
      );
      await fontSearch.fill('Courier');
      const courier = editor.locator('.font-options button').filter({ hasText: 'Courier Prime' });
      await courier.waitFor();
      assert.ok(
        await courier
          .locator('span')
          .evaluate((node) => getComputedStyle(node).fontFamily.includes('Courier Prime')),
      );
      await courier.click();
      assert.equal(
        await editor.locator('.designer-drawing svg text').first().getAttribute('font-family'),
        'Courier Prime',
      );
      await editor.getByRole('button', { name: 'Añadir rectángulo', exact: true }).click();
      await editor.getByLabel('Capa Actual', { exact: true }).fill('Fondo central');
      await editor.locator('.designer-stroke-width').fill('3');
      const borderRole = editor.getByRole('combobox', { name: 'Vincular trazo con', exact: true });
      assert.deepEqual(await borderRole.locator('option').allTextContents(), [
        'Color de canción',
        'Color de artista',
        'Color de elementos',
        'Color de papel',
        'Color propio',
      ]);
      await borderRole.selectOption('paper');
      assert.equal(await borderRole.inputValue(), 'paper');
      const borderPreview = editor.locator('.designer-drawing svg rect[stroke-width]').last();
      await editor.getByRole('button', { name: 'Papel', exact: true }).click();
      const borderPalette = page.locator('.color-popover:visible');
      await borderPalette.getByRole('button', { name: 'Usar Rojo #FF0000', exact: true }).click();
      assert.equal(await borderPreview.getAttribute('stroke'), '#ff0000');
      await editor
        .locator('.designer-border-row')
        .getByRole('button', { name: 'Color trazo', exact: true })
        .click();
      await page
        .getByRole('region', { name: 'Selector de Color trazo' })
        .getByRole('button', { name: 'Usar Verde #008000', exact: true })
        .click();
      assert.equal(await borderRole.inputValue(), 'fixed');
      assert.equal(await borderPreview.getAttribute('stroke'), '#008000');
      const borderControls = await editor
        .locator(
          '.designer-border-row:not(.designer-object-paint-row) input, .designer-border-row:not(.designer-object-paint-row) select, .designer-border-row:not(.designer-object-paint-row) .color-trigger',
        )
        .evaluateAll((nodes) =>
          nodes.map((node) => {
            const rect = node.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, height: rect.height };
          }),
        );
      assert.equal(borderControls.length, 3);
      assert.ok(
        borderControls.every((control) => Math.abs(control.bottom - borderControls[0].bottom) < 2),
      );
      const [cardMmWidth, cardMmHeight] = (
        await editor.locator('.designer-preview-options > span').textContent()
      )
        .split('×')
        .map((value) => parseFloat(value));
      const mmX = (value) => (value * cardMmWidth) / 300;
      const mmY = (value) => (value * cardMmHeight) / 150;
      const nearMeasure = async (label, expected, tolerance = 0.02) =>
        assert.ok(
          Math.abs(
            Number(await editor.getByLabel(label, { exact: true }).inputValue()) - expected,
          ) < tolerance,
          label,
        );
      const widthField = editor.getByLabel('Ancho', { exact: true });
      await widthField.fill(String(mmX(160)));
      await widthField.press('Tab');
      await editor.getByRole('button', { name: 'Centrar horizontalmente', exact: true }).click();
      await nearMeasure('X', mmX(70));
      await editor.getByRole('button', { name: 'Deshacer en plantilla', exact: true }).click();
      await editor.getByRole('button', { name: 'Rehacer en plantilla', exact: true }).click();
      await editor.getByRole('button', { name: 'Enviar capa hacia atrás', exact: true }).click();
      await editor.locator('input[type="file"][accept*=".svg"]').setInputFiles({
        name: 'adorno.svg',
        mimeType: 'image/svg+xml',
        buffer: Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><path d="M0 25L50 0L100 25L50 50Z" fill="#28548a"/><script>alert("unsafe")</script></svg>',
        ),
      });
      await page.waitForFunction(
        () => document.querySelectorAll('.designer-layers li').length === 5,
      );
      assert.equal(
        await editor.getByLabel('Capa Actual', { exact: true }).inputValue(),
        'adorno.svg',
      );
      const stage = editor.locator('.designer-stage');
      await stage.scrollIntoViewIfNeeded();
      await stage.focus();
      await page.keyboard.press('ArrowRight');
      await nearMeasure('X', mmX(10) + 1);
      const rect = await stage.boundingBox();
      const from = { x: rect.x + (61 * rect.width) / 300, y: rect.y + (80 * rect.height) / 150 };
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + (16 * rect.width) / 300, from.y + (10 * rect.height) / 150, {
        steps: 5,
      });
      await page.mouse.up();
      await nearMeasure('X', mmX(26) + 1, 0.3);
      await nearMeasure('Y', mmY(65), 0.3);
      const handle = editor.locator('.designer-resize');
      const handleRect = await handle.boundingBox();
      await page.mouse.move(
        handleRect.x + handleRect.width / 2,
        handleRect.y + handleRect.height / 2,
      );
      await page.mouse.down();
      await page.mouse.move(
        handleRect.x + handleRect.width / 2 + (20 * rect.width) / 300,
        handleRect.y + handleRect.height / 2 + (10 * rect.height) / 150,
        { steps: 5 },
      );
      await page.mouse.up();
      await nearMeasure('Ancho', mmX(120), 0.3);
      await nearMeasure('Alto', mmY(60), 0.3);
      const layout = await editor.evaluate((node) => {
        const r = node.getBoundingClientRect();
        const tools = Array.from(node.querySelectorAll('.designer-tools .control-icon')).map(
          (b) => {
            const rect = b.getBoundingClientRect();
            return { height: rect.height, width: rect.width };
          },
        );
        const inputs = Array.from(node.querySelectorAll('.designer-measures input')).map(
          (input) => {
            const rect = input.getBoundingClientRect();
            return { left: rect.left, top: rect.top, height: rect.height };
          },
        );
        return {
          left: r.left,
          right: r.right,
          overflow: node.scrollWidth - node.clientWidth,
          tools,
          inputs,
        };
      });
      assert.ok(layout.left >= 0 && layout.right <= width + 1, 'El modal cabe en el viewport');
      assert.ok(layout.overflow <= 1, 'El editor no tiene desbordamiento horizontal');
      assert.ok(
        layout.tools.every((b) => b.width === 42 && b.height === 42),
        'Iconos homogéneos',
      );
      assert.ok(
        layout.inputs.every((input) => input.height === 42),
        'Campos con la misma altura',
      );
      if (width === 360)
        for (let i = 0; i < 6; i += 2) {
          assert.ok(Math.abs(layout.inputs[i].top - layout.inputs[i + 1].top) < 1);
          assert.ok(layout.inputs[i].left < layout.inputs[i + 1].left);
        }

      // El candado protege la capa, mientras el ojo sigue controlando el dibujo.
      const lockName = 'Bloqueo de capa: adorno.svg';
      const lock = editor.getByRole('button', { name: lockName, exact: true });
      const eye = editor.getByRole('button', {
        name: 'Visibilidad de capa: adorno.svg',
        exact: true,
      });
      assert.equal(await lock.getAttribute('aria-pressed'), 'false');
      await lock.click();
      assert.equal(await lock.getAttribute('aria-pressed'), 'true');
      const row = editor.locator('.designer-layers li').filter({
        has: page.getByRole('button', { name: lockName, exact: true }),
      });
      const buttons = await row.locator('button.control-icon').evaluateAll((elements) =>
        elements.map((button) => {
          const rect = button.getBoundingClientRect();
          return { width: rect.width, height: rect.height, center: rect.top + rect.height / 2 };
        }),
      );
      assert.equal(buttons.length, 3);
      assert.ok(buttons.every((button) => button.width === 42 && button.height === 42));
      assert.ok(buttons.every((button) => Math.abs(button.center - buttons[0].center) < 1));
      await row.screenshot({ path: '.test-artifacts/locked-layer-' + width + '.png' });
      const image = editor.locator('.designer-drawing svg image');
      await eye.click();
      assert.equal(await eye.getAttribute('aria-pressed'), 'false');
      await image.waitFor({ state: 'detached' });
      await eye.click();
      assert.equal(await eye.getAttribute('aria-pressed'), 'true');
      await image.waitFor({ state: 'visible' });
      const xInput = editor.getByLabel('X', { exact: true });
      assert.ok(await xInput.isDisabled());
      assert.ok(await row.getByRole('button', { name: 'Eliminar capa: adorno.svg' }).isDisabled());
      assert.ok(await editor.getByRole('button', { name: 'Enviar capa hacia atrás' }).isDisabled());
      assert.equal(await handle.count(), 0);
      await editor.getByRole('button', { name: 'Eliminar capa: Título cara A' }).click();
      assert.equal(await editor.locator('.designer-layers li').count(), 4);
      assert.equal(await row.locator('.designer-layer-name').getAttribute('aria-pressed'), 'true');
      await editor.getByRole('button', { name: 'Deshacer en plantilla', exact: true }).click();
      assert.equal(await editor.locator('.designer-layers li').count(), 5);
      await stage.scrollIntoViewIfNeeded();
      const lockedRect = await stage.boundingBox();
      const lockX = lockedRect.x + (80 * lockedRect.width) / 300;
      const lockY = lockedRect.y + (110 * lockedRect.height) / 150;
      await page.mouse.click(lockX, lockY);
      assert.equal(
        await editor.getByLabel('Capa Actual', { exact: true }).inputValue(),
        'Título cara B',
      );
      await row.locator('.designer-layer-name').click();
      await stage.focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Delete');
      await nearMeasure('X', mmX(26) + 1, 0.3);
      assert.equal(await editor.locator('.designer-layers li').count(), 5);
      await editor.getByRole('button', { name: 'Vaciar lienzo', exact: true }).click();
      assert.equal(await editor.locator('.designer-layers li').count(), 1);
      assert.equal(await lock.getAttribute('aria-pressed'), 'true');
      await editor.getByRole('button', { name: 'Deshacer en plantilla', exact: true }).click();
      assert.equal(await editor.locator('.designer-layers li').count(), 5);

      await editor
        .getByRole('button', { name: 'Exportar plantilla JSON', exact: true })
        .scrollIntoViewIfNeeded();
      const downloadPromise = page.waitForEvent('download');
      await editor.getByRole('button', { name: 'Exportar plantilla JSON', exact: true }).click();
      assert.equal((await downloadPromise).suggestedFilename(), 'title-studio-plantilla.json');
      await stage.scrollIntoViewIfNeeded();
      await page.screenshot({ path: '.test-artifacts/designer-' + width + '.png', fullPage: true });
      await editor.getByRole('button', { name: 'Título cara A', exact: true }).click();
      await editor.getByRole('button', { name: 'Fondo', exact: true }).click();
      await page.getByRole('button', { name: /Vincular a Papel actual/ }).click();
      await editor.getByRole('button', { name: 'Guardar plantilla', exact: true }).click();
      await editor.waitFor({ state: 'detached' });
      const card = page
        .locator('.template-card')
        .filter({ hasText: 'Plantilla navegador ' + width });
      await card.waitFor();
      await page.reload();
      await card.waitFor();
      await card.locator('.template-name').click();
      await styleTitle.waitFor();
      await styleModal.locator('.custom-style-preview svg image').waitFor({ state: 'visible' });
      await styleModal.getByRole('button', { name: 'Color del papel', exact: true }).click();
      await page.getByRole('button', { name: 'Usar Verde #008000', exact: true }).click();
      await page
        .getByRole('button', { name: 'Usar Verde #008000', exact: true })
        .waitFor({ state: 'hidden' });
      const linkedBackground = styleModal.locator('.custom-style-preview [data-text-background]');
      assert.equal(await linkedBackground.getAttribute('fill'), '#008000');
      const previewText = styleModal.locator('.custom-style-preview svg text');
      const songSize = styleModal.getByLabel('Tamaño canciones', { exact: true });
      assert.equal(
        Number(await songSize.inputValue()),
        Number(Number(await previewText.first().getAttribute('font-size')).toFixed(2)),
      );
      const baseSong = await songSize.inputValue();
      const artistSize = styleModal.getByLabel('Tamaño artista', { exact: true });
      const baseArtist = await artistSize.inputValue();
      const adjustedSong = Number(baseSong) + 3;
      await songSize.fill(String(adjustedSong));
      await songSize.press('Tab');
      await artistSize.fill(String(Number(baseArtist) + 2));
      await artistSize.press('Tab');
      assert.equal(
        Number(await previewText.first().getAttribute('font-size')).toFixed(2),
        adjustedSong.toFixed(2),
      );
      if (width === 360)
        await styleModal.screenshot({ path: '.test-artifacts/estilo-tamanos-movil.png' });
      await styleModal
        .getByRole('button', { name: 'Restablecer tamaño de canciones de la plantilla' })
        .click();
      await styleModal
        .getByRole('button', { name: 'Restablecer tamaño de artista de la plantilla' })
        .click();
      assert.equal(await songSize.inputValue(), baseSong);
      assert.equal(await artistSize.inputValue(), baseArtist);
      if (width === 360) {
        // La canción A tiene una fuente propia en su capa, asignada en el editor.
        assert.equal(await previewText.first().getAttribute('font-family'), 'Courier Prime');
        assert.match(
          await styleModal
            .locator('.font-picker')
            .filter({ hasText: 'Fuente canciones' })
            .locator('summary')
            .textContent(),
          /Courier Prime/,
        );
        await chooseStyleFont('Fuente canciones', /Monoespaciada/);
        assert.equal(await previewText.first().getAttribute('font-family'), 'monospace');
        await chooseStyleFont('Fuente artista', /Arial · Sans/);
        assert.equal(
          await previewText.filter({ hasText: /Elvis Presley/i }).getAttribute('font-family'),
          'Arial',
        );
      }
      await styleModal.getByRole('button', { name: 'Guardar estilo' }).click();
      await styleModal.waitFor({ state: 'hidden' });
      if (width === 360) await page.reload();
      await card.locator('.template-name').click();
      assert.equal(await linkedBackground.getAttribute('fill'), '#008000');
      if (width === 360) {
        assert.equal(await previewText.first().getAttribute('font-family'), 'monospace');
        assert.equal(
          await previewText.filter({ hasText: /Elvis Presley/i }).getAttribute('font-family'),
          'Arial',
        );
        await styleModal.screenshot({ path: '.test-artifacts/style-font-360.png' });
      }
      await styleModal.getByRole('button', { name: 'Cerrar estilos' }).click();
      await styleModal.waitFor({ state: 'hidden' });
      await page
        .getByRole('button', { name: 'Editar plantilla Plantilla navegador ' + width, exact: true })
        .click();
      assert.equal(await lock.getAttribute('aria-pressed'), 'true');
      await lock.click();
      await editor.getByRole('button', { name: 'adorno.svg', exact: true }).click();
      assert.ok(await xInput.isEnabled());
      await editor.getByRole('button', { name: 'Cerrar editor de plantilla', exact: true }).click();
      await editor.waitFor({ state: 'detached' });
      assert.ok(
        await page.evaluate(() =>
          JSON.parse(localStorage.getItem('title-studio-v3')).settings.colorPalette.includes(
            '#ab12cd',
          ),
        ),
      );

      // El pie mantiene los tres controles dentro de la tarjeta en todos los anchos.
      const footer = await card.locator('.template-info').evaluate((node) => {
        const bounds = node.getBoundingClientRect();
        return {
          left: bounds.left,
          right: bounds.right,
          top: bounds.top,
          bottom: bounds.bottom,
          buttons: Array.from(node.querySelectorAll('.template-actions button')).map((button) => {
            const rect = button.getBoundingClientRect();
            return {
              left: rect.left,
              right: rect.right,
              top: rect.top,
              bottom: rect.bottom,
              width: rect.width,
              height: rect.height,
            };
          }),
        };
      });
      assert.equal(footer.buttons.length, 3, 'Las acciones propias están dentro del pie');
      assert.ok(
        footer.buttons.every((button) => button.width === 42 && button.height === 42),
        'Controles del mismo tamaño',
      );
      assert.ok(
        footer.buttons.every(
          (button) =>
            button.left >= footer.left &&
            button.right <= footer.right &&
            button.top >= footer.top &&
            button.bottom <= footer.bottom,
        ),
        'Acciones contenidas en el pie',
      );
      assert.ok(
        footer.buttons.every((button) => Math.abs(button.top - footer.buttons[0].top) < 1),
        'Acciones alineadas',
      );
      assert.equal(await card.locator('.template-info').getByText('↗', { exact: true }).count(), 0);
      await card.screenshot({ path: '.test-artifacts/compact-template-' + width + '.png' });

      await page
        .locator('.template-entry')
        .filter({ has: card })
        .getByRole('button', { name: 'Editar plantilla Plantilla navegador ' + width, exact: true })
        .click();
      await editor.waitFor();
      assert.equal(
        await editor.getByLabel('Nombre', { exact: true }).inputValue(),
        'Plantilla navegador ' + width,
      );
      assert.equal(await editor.locator('.designer-layers li').count(), 5);
      assert.equal(
        await editor.locator('.designer-drawing svg text').first().getAttribute('font-family'),
        'Courier Prime',
      );
      await editor.getByRole('button', { name: 'Cerrar editor de plantilla', exact: true }).click();
      await editor.waitFor({ state: 'detached' });
      if (width === 360 || width === 1280) {
        await rail.getByRole('button', { name: 'Ajustes', exact: true }).click();
        await page.getByRole('button', { name: 'Nueva jukebox', exact: true }).click();
        await page.getByLabel('Nombre de la jukebox').fill('Jukebox rectangular');
        await page.getByLabel('Ancho de la etiqueta · mm').fill('70');
        await page.getByLabel('Alto de la etiqueta · mm').fill('30');
        await page.getByRole('radio', { name: 'Rectangular', exact: true }).check();
        const margin = page.getByLabel('Margen interior por lado · mm');
        assert.equal(await margin.inputValue(), '4');
        await margin.fill('5');
        await page.getByRole('button', { name: 'Guardar jukebox', exact: true }).click();
        await page.locator('.panel.settings').screenshot({
          path: `.test-artifacts/perfiles-jukebox-${width}.png`,
          animations: 'disabled',
          style: '.v-snackbar { visibility: hidden }',
        });
        await rail.getByRole('button', { name: /Composici[oó]n/ }).click();
        await page.getByRole('button', { name: 'Nueva composición', exact: true }).click();
        await page
          .getByLabel('Jukebox para la nueva composición')
          .selectOption({ label: 'Jukebox rectangular' });
        await page.getByRole('button', { name: 'Crear composición', exact: true }).click();
        const profile = page.getByLabel('Jukebox de la composición');
        assert.equal(await profile.locator('option:checked').textContent(), 'Jukebox rectangular');
        await page.getByRole('button', { name: 'Insertar discos', exact: true }).click();
        await page.locator('.picker-list input:not(:disabled)').first().check();
        await page.getByRole('button', { name: 'Insertar 1', exact: true }).click();
        const placed = page.locator('.composition-viewport .positioned-svg').first();
        await placed.locator('[data-holder-outline]').waitFor();
        assert.equal(await placed.locator('svg').first().getAttribute('width'), '70mm');
        assert.match(await placed.locator('[data-holder-outline]').getAttribute('d'), /Q/);
        await page.getByLabel('Zoom de composición').selectOption('1.5');
        await page.locator('.composition-manager').screenshot({
          path: `.test-artifacts/jukebox-en-composicion-${width}.png`,
        });
        const title = placed.locator('text[data-card-title="a"]').first();
        const artist = placed.locator('text[data-card-title="artistCenter"]').first();
        if (width === 1280) {
          await page.getByLabel('Zoom de composición').selectOption('3');
          await title.dblclick({ timeout: 8000 });
          const edit = page.getByLabel('Editar título cara A', { exact: true });
          assert.ok(await edit.evaluate((input) => document.activeElement === input));
          assert.equal(await page.locator('.card-form-modal').count(), 0);
          await edit.fill('Título de prueba');
          const handle = page.getByRole('button', { name: 'Arrastrar el título en horizontal' });
          const grip = await handle.boundingBox();
          const before = await edit.boundingBox();
          const dx = ((await placed.boundingBox()).width * 2) / 70;
          await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
          await page.mouse.down();
          await page.mouse.move(grip.x + grip.width / 2 + dx, grip.y + grip.height / 2 + 20);
          await page.mouse.up();
          const after = await edit.boundingBox();
          assert.ok(after.x > before.x);
          assert.equal(after.y, before.y);
          assert.ok(await edit.evaluate((input) => document.activeElement === input));
          await placed
            .locator('..')
            .screenshot({ path: '.test-artifacts/titulo-en-tarjeta-1280.png' });
          await edit.press('Enter');
          const savedTitle = await page.evaluate(() => {
            const state = JSON.parse(localStorage.getItem('title-studio-v3'));
            const item = state.compositions.find((c) => c.id === state.activeComposition).items[0];
            const original = state.collections
              .flatMap((c) => c.cards)
              .find((c) => c.id === item.cardId);
            return { text: item.text.a, offset: item.titleOffsets.a, original: original.a };
          });
          assert.equal(savedTitle.text, 'Título de prueba');
          assert.equal(savedTitle.offset, 2);
          assert.notEqual(savedTitle.original, savedTitle.text);
          await title.dblclick({ timeout: 8000 });
          await edit.fill('No guardar este cambio');
          await edit.press('Escape');
          assert.equal(await edit.count(), 0);
          assert.match(await title.textContent(), /Título de prueba/);
          await artist.dblclick({ timeout: 8000 });
          const artistEdit = page.getByLabel('Editar artista central', { exact: true });
          await artistEdit.fill('Artista para esta tarjeta');
          await placed
            .locator('..')
            .screenshot({ path: '.test-artifacts/artista-en-tarjeta-1280.png' });
          await artistEdit.press('Enter');
          assert.match(await artist.textContent(), /Artista para esta tarjeta/);
          const savedArtist = await page.evaluate(() => {
            const state = JSON.parse(localStorage.getItem('title-studio-v3'));
            const item = state.compositions.find((c) => c.id === state.activeComposition).items[0];
            const original = state.collections
              .flatMap((c) => c.cards)
              .find((c) => c.id === item.cardId);
            return { printed: item.text.artistCenter, original: original.artist };
          });
          assert.notEqual(savedArtist.printed, savedArtist.original);
        } else {
          await title.tap({ timeout: 8000 });
          await title.tap({ timeout: 8000 });
          const dialog = page.locator('.card-form-modal');
          const song = dialog.getByLabel('Canción A', { exact: true });
          await song.fill('Título desde móvil');
          assert.equal(await dialog.getByLabel('Canción B', { exact: true }).count(), 0);
          const slider = dialog.getByRole('slider', { name: 'Desplazamiento horizontal · mm' });
          assert.equal(await dialog.locator('output').textContent(), '0');
          assert.equal(await slider.inputValue(), '0');
          await slider.fill('-1');
          assert.equal(await dialog.locator('output').textContent(), '-1');
          await slider.fill('2');
          assert.equal(await dialog.locator('output').textContent(), '+2');
          await dialog.screenshot({ path: '.test-artifacts/titulo-doble-toque-360.png' });
          await dialog.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
          assert.match(await title.textContent(), /Título desde móvil/);
          await artist.tap({ timeout: 8000 });
          await artist.tap({ timeout: 8000 });
          await dialog.getByLabel('Artista central', { exact: true }).fill('Artista móvil');
          await dialog.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
          assert.match(await artist.textContent(), /Artista móvil/);
        }
      }
      assert.deepEqual(errors, [], 'Sin errores de ejecución Vue');
      console.log(
        `PASS: editor real, importación, historial, guardado y medidas a ${width} px (${((performance.now() - start) / 1000).toFixed(1)} s)`,
      );
    } finally {
      await context.close();
    }
  }
  // Cada anchura utiliza su propia sesión y escribe capturas con nombres distintos.
  const results = await Promise.allSettled([
    ...[360, 720, 1280].map(checkViewport),
    checkOpenCatalog(360),
    checkOpenCatalog(1280),
  ]);
  const failures = results.filter((result) => result.status === 'rejected');
  if (failures.length) {
    throw new AggregateError(
      failures.map((failure) => failure.reason),
      'Fallaron las comprobaciones de navegador',
    );
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
