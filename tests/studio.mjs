import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { DOMParser } from 'linkedom';
import assert from 'node:assert/strict';
import { ref, computed, watch, nextTick } from 'vue';
import XLSX from 'xlsx';
// --- Entorno mínimo: ejecuta la lógica Vue sin abrir un navegador real ---
let app;
const storage = new Map(),
  downloaded = [];
const context = {
  DOMParser,
  Vue: {
    ref,
    computed,
    watch,
    nextTick,
    createApp: (options) => {
      app = options.setup();
      return {
        use() {
          return this;
        },
        mount() {},
        component() {
          return this;
        },
      };
    },
  },
  Vuetify: { createVuetify: () => ({}) },
  XLSX,
  localStorage: { getItem: (k) => storage.get(k) || null, setItem: (k, v) => storage.set(k, v) },
  innerWidth: 360,
  crypto: globalThis.crypto,
  window: {},
  document: {
    querySelector: () => null,
    createElement: (tag) =>
      tag === 'canvas'
        ? {
            getContext: () => ({
              font: '',
              measureText(text) {
                const px = Number(/([0-9.]+)px/.exec(this.font)?.[1]) || 20;
                const familyScale = this.font.includes('Oswald') ? 0.7 : 1;
                const units = Array.from(text).reduce(
                  (sum, char) =>
                    sum +
                    (/\s/.test(char)
                      ? 0.3
                      : /[ilI.,'!]/.test(char)
                        ? 0.28
                        : /[MW@]/.test(char)
                          ? 0.9
                          : 0.6),
                  0,
                );
                return { width: units * px * familyScale };
              },
            }),
          }
        : { click() {} },
  },
  URL: {
    createObjectURL: (blob) => {
      downloaded.push(blob);
      return '';
    },
    revokeObjectURL() {},
  },
  Blob,
  setTimeout: () => {},
};
// --- Composición, geometría física e impresión ---
vm.runInNewContext(readFileSync('src/components.js', 'utf8'), context);
vm.runInNewContext(readFileSync('src/designer.js', 'utf8'), context);
vm.runInNewContext(readFileSync('src/pdf.js', 'utf8'), context);
vm.runInNewContext(readFileSync('src/app.js', 'utf8'), context);
assert.equal(app.cards.value.length, 6);
assert.equal(app.compositionCards.value.length, 0);
app.addToComposition(app.cards.value.slice(0, 2).map((c) => c.id));
await nextTick();
assert.equal(app.compositionCards.value.length, 2);
app.composition.value.items[0].x = 20;
await nextTick();
app.printSource.value = 'composition';
const compositionJob = app.printJob();
assert.equal(compositionJob.pages[0][0].x, 37);
assert.equal(compositionJob.pages[0].length, 2);
app.settings.value.orientation = 'landscape';
await nextTick();
assert.deepEqual([...app.dimensions.value], [297, 210]);
assert.equal(app.printCols.value, 3);
assert.equal(app.effectiveSettings.value.width, 76);
assert.equal(app.effectiveSettings.value.height, 38);
assert.equal(app.composition.value.items[0].x, 10);
app.printSource.value = 'collection';
const collectionJob = app.printJob();
assert.equal(collectionJob.pages.flat().length, 6);
assert.deepEqual([...collectionJob.dims], [297, 210]);
// Las marcas comparten la colocación física final y no atraviesan ninguna tarjeta.
for (const job of [compositionJob, collectionJob]) {
  const items = job.pages[0];
  const marks = context.StudioPDF.marks(job.s, job.dims, items);
  assert.ok(marks.some(([x1, , x2]) => x1 === items[0].x && x1 === x2));
  assert.ok(marks.some(([x1, , x2]) => x1 === job.dims[0] / 2 && x1 === x2));
  for (const [x1, y1, x2, y2] of marks) {
    assert.ok(x1 >= 0 && x2 <= job.dims[0] && y1 >= 0 && y2 <= job.dims[1]);
    assert.ok(
      items.every(
        ({ x, y }) =>
          Math.max(x1, x2) < x ||
          Math.min(x1, x2) > x + job.s.width ||
          Math.max(y1, y2) < y ||
          Math.min(y1, y2) > y + job.s.height,
      ),
    );
  }
}
assert.equal(context.StudioPDF.marks(collectionJob.s, collectionJob.dims, []).length, 0);
const printGeometry = context.StudioPDF;
const crossSettings = { width: 80, height: 25, margin: 10, gap: 0, guides: false, crosses: true };
const crossPaper = [210, 297];
const crosses = printGeometry.marks(crossSettings, crossPaper, []);
assert.equal(crosses.length, 3 * 12 * 2);
assert.equal(new Set(crosses.map(String)).size, crosses.length);
assert.deepEqual(Array.from(crosses[0]), [23.75, 10, 26.25, 10]);
assert.deepEqual(Array.from(crosses.at(-1)), [185, 283.75, 185, 286.25]);
assert.equal(printGeometry.marks({ ...crossSettings, crosses: false }, crossPaper, []).length, 0);
assert.equal(printGeometry.marks({ ...crossSettings, gap: 1 }, crossPaper, []).length, 0);
for (const gap of [0, 3, 4, 8]) {
  const settings = { width: 76, height: 38, gap, bleed: true };
  const dims = [210, 297];
  const cards = [
    { x: 20, y: 10, card: { paper: '#ffdddd' } },
    { x: 96 + gap, y: 10, card: { paper: '#ddffdd' } },
    { x: 20, y: 48 + gap, card: { paper: 'transparent' } },
  ];
  const marks = printGeometry.marks(settings, dims, cards);
  const betweenColumns = marks.filter(([x1, y1, x2]) => x1 > 96 && x2 < 96 + gap && y1 === 10);
  const betweenRows = marks.filter(([x1, y1, , y2]) => x1 === 20 && y1 > 48 && y2 < 48 + gap);
  const bleed = printGeometry.bleeds(settings, dims, cards);
  assert.equal(betweenColumns.length, gap >= 4 ? 1 : 0);
  assert.equal(betweenRows.length, gap >= 4 ? 1 : 0);
  assert.equal(bleed.length, gap >= 4 ? 2 : 0);
  assert.equal(printGeometry.bleeds({ ...settings, bleed: false }, dims, cards).length, 0);
  if (gap >= 4) {
    assert.equal(bleed[0].x, 19);
    assert.equal(bleed[0].y, 9);
    assert.equal(bleed[0].width, 78);
    assert.equal(bleed[0].height, 40);
    assert.equal(bleed[0].fill, '#ffdddd');
    assert.equal(bleed[1].fill, '#ddffdd');
    assert.equal(bleed[1].x - bleed[0].x - bleed[0].width, gap - 2);
    assert.ok(betweenColumns[0][0] > bleed[0].x + bleed[0].width);
    assert.ok(betweenColumns[0][2] < bleed[1].x);
    const clipped = printGeometry.bleeds(settings, dims, [{ ...cards[0], x: 0, y: 0 }])[0];
    assert.equal(clipped.x, 0);
    assert.equal(clipped.y, 0);
    assert.equal(clipped.width, 77);
    assert.equal(clipped.height, 39);
  }
}
app.composition.value.items[0].x = 23;
await nextTick();
// --- Recuperación completa y copias parciales ---
const backup = JSON.parse(storage.get('title-studio-v3'));
const originalId = app.cards.value[0].id;
app.copyComposition();
await nextTick();
assert.equal(app.compositions.value.length, 2);
app.deleteComposition();
await nextTick();
assert.equal(app.compositions.value.length, 1);
app.undo();
await nextTick();
assert.equal(app.compositions.value.length, 2);
app.pendingBackup.value = backup;
app.loadBackup();
await nextTick();
assert.equal(app.compositions.value.length, 1);
assert.equal(app.cards.value[0].id, originalId);
assert.equal(app.compositionCards.value.length, 2);
assert.equal(app.composition.value.items[0].x, 23);
const scoped = {
  kind: 'composition',
  composition: JSON.parse(JSON.stringify(app.composition.value)),
  cards: JSON.parse(JSON.stringify(app.compositionCards.value)),
  settings: JSON.parse(JSON.stringify(app.settings.value)),
};
app.pendingBackup.value = scoped;
app.loadBackup();
await nextTick();
assert.equal(
  app.compositions.value.length,
  1,
  'Una copia parcial no introduce selecciones repetidas',
);
scoped.cards[0].number = '';
scoped.cards[1].number = 'A7';
app.loadBackup();
await nextTick();
assert.equal(app.compositions.value.length, 2);
assert.equal(app.cards.value.length, 8);
assert.notEqual(app.composition.value.items[0].cardId, originalId);
assert.equal(app.compositionCards.value.length, 2);
assert.deepEqual(Array.from(app.compositionCards.value, (card) => card.number).sort(), [
  'A7',
  'A8',
]);
app.newCollection();
app.groupName.value = 'Otros discos';
app.saveGroup();
await nextTick();
assert.equal(app.cards.value.length, 0);
assert.equal(app.collections.value.length, 2);
// --- Importación extensa y paginación ---
app.pasted.value =
  'Artista;Cara A;Cara B;Selección\n' +
  Array.from({ length: 1000 }, (_, i) => `Artista ${i};Canción ${i};B;B${i}`).join('\n');
app.parsePasted();
assert.equal(app.importRows.value.length, 1000);
app.commitImport();
await nextTick();
assert.equal(app.cards.value.length, 1000);
assert.equal(app.pagedCards.value.length, 25);
assert.equal(app.totalPages.value, 40);
app.filters.value.artist = 'Artista 99';
await nextTick();
assert.equal(app.filtered.value.length, 11);
assert.equal(app.pagedCards.value.length, 11);
app.settings.value.jukeboxes[0].width = 400;
await nextTick();
assert.equal(app.validPrint.value, false);
// Collection switching clears stale filters/selections; print source persists in full backup.
app.settings.value.jukeboxes[0].width = 76;
await nextTick();
const second = app.activeCollection.value;
app.activeCollection.value = app.collections.value[0].id;
await nextTick();
assert.equal(app.cards.value.length, 8);
app.activeCollection.value = second;
await nextTick();
assert.equal(app.cards.value.length, 1000);
app.printSource.value = 'composition';
await nextTick();
assert.equal(JSON.parse(storage.get('title-studio-v3')).printSource, 'composition');
app.addToComposition(app.cards.value.slice(0, 3).map((c) => c.id));
await nextTick();
app.reflow();
await nextTick();
const ids = app.composition.value.items.map((i) => i.cardId);
app.moveItem(ids[0], 2);
await nextTick();
assert.deepEqual(
  [...app.composition.value.items.slice(0, 3).map((i) => i.cardId)],
  [ids[1], ids[2], ids[0]],
);
app.composition.value.items.forEach((i, k) => {
  assert.equal(i.x, 10 + (k % app.printCols.value) * 80);
});
app.removeFromComposition(ids[1]);
await nextTick();
assert.equal(app.composition.value.items[0].x, 90);
// Empty slots remain available, creation occupies the requested slot and persists in output.
assert.equal(app.compositionSlots.value[0].item, undefined);
app.view.value = 'compose';
const countBeforeCreate = app.cards.value.length;
app.createAtSlot(0);
await nextTick();
assert.equal(app.editorDialog.value, true);
assert.equal(app.cards.value.length, countBeforeCreate);
app.editorDialog.value = false;
assert.equal(app.compositionSlots.value[0].item, undefined);
app.createAtSlot(0);
app.insertMode.value = 'new';
app.draft.value.artist = 'Nuevo artista';
app.saveCardEditor();
await nextTick();
const created = app.current.value.id,
  createdItem = app.currentItem.value.id;
assert.equal(app.slotIndex(app.currentItem.value), 0);
app.actionCardId.value = null;
app.selectCard(createdItem);
assert.equal(app.actionCardId.value, createdItem);
app.editCard();
assert.equal(app.editorMode.value, 'edit');
app.draft.value.artist = 'Cambio cancelado';
app.editorDialog.value = false;
assert.equal(app.current.value.artist, 'Nuevo artista');
app.editCard();
app.draft.value.artist = 'Cambio guardado';
app.saveCardEditor();
assert.equal(app.current.value.artist, 'Cambio guardado');
app.duplicateInComposition();
assert.equal(app.editorMode.value, 'duplicate');
const beforeDuplicate = app.compositionCards.value.length,
  beforeDiscs = app.cards.value.length;
app.saveCardEditor();
await nextTick();
assert.equal(app.compositionCards.value.length, beforeDuplicate + 1);
assert.equal(app.cards.value.length, beforeDiscs);
assert.equal(app.current.value.id, created);
const duplicateId = app.currentItem.value.id;
app.requestDelete();
assert.equal(app.deleteDialog.value, true);
assert.ok(app.composition.value.items.some((i) => i.id === duplicateId));
app.confirmDelete();
assert.ok(!app.composition.value.items.some((i) => i.id === duplicateId));
assert.ok(app.cards.value.some((c) => c.id === created));
app.removeFromComposition(createdItem);
await nextTick();
assert.equal(app.compositionSlots.value[0].item, undefined);
app.moveItem(ids[0], app.printCols.value * app.printRows.value + 2);
await nextTick();
assert.equal(app.compositionPages.value, 2);
app.addSheet();
await nextTick();
assert.equal(app.compositionPages.value, 3);
app.printSource.value = 'composition';
assert.ok(
  app
    .printJob()
    .pages.flat()
    .some((item) => item.x === 190.5),
);
assert.equal(
  JSON.parse(storage.get('title-studio-v3')).compositions.find(
    (c) => c.id === app.activeComposition.value,
  ).pages,
  3,
);
const target = { closest: () => true };
app.gestureStart({ touches: [{ clientX: 20, clientY: 80 }], target });
app.gestureEnd({ changedTouches: [{ clientX: 140, clientY: 90 }] });
assert.equal(app.drawer.value, true);
app.gestureStart({ touches: [{ clientX: 140, clientY: 80 }], target });
app.gestureEnd({ changedTouches: [{ clientX: 20, clientY: 90 }] });
assert.equal(app.drawer.value, false);
const savedSlots = app.composition.value.items.map((i) => app.slotIndex(i));
app.settings.value.orientation = 'portrait';
await nextTick();
assert.deepEqual(
  app.composition.value.items.map((i) => app.slotIndex(i)),
  savedSlots,
);
// Cross-collection insertion references the original vinyl and stores style per placement.
const mainComposition = app.activeComposition.value,
  foreign = app.collections.value[0].cards[0],
  foreignStyle = foreign.style;
app.createAtSlot(0);
app.chooseSource(foreign.id);
app.openStyle(true);
app.useTemplate(app.templates[2]);
app.styleDialog.value = false;
app.saveCardEditor();
await nextTick();
const firstPlacement = app.currentItem.value.id;
assert.equal(app.current.value.id, foreign.id);
assert.equal(app.current.value.style, 'block');
assert.equal(foreign.style, foreignStyle);
const collectionSize = app.collections.value[0].cards.length;
app.newComposition();
await nextTick();
const otherComposition = app.activeComposition.value;
app.createAtSlot(4);
app.chooseSource(foreign.id);
app.openStyle(true);
app.useTemplate(app.templates[1]);
app.styleDialog.value = false;
app.saveCardEditor();
await nextTick();
assert.equal(app.current.value.style, 'ribbon');
assert.equal(app.slotIndex(app.currentItem.value), 4);
assert.equal(app.collections.value[0].cards.length, collectionSize);
app.activeComposition.value = mainComposition;
await nextTick();
app.selectCard(firstPlacement);
assert.equal(app.current.value.style, 'block');
assert.equal(app.slotIndex(app.currentItem.value), 0);
app.beginMove();
assert.equal(app.movingItemId.value, firstPlacement);
app.slotClick({ index: 7 });
await nextTick();
assert.equal(app.slotIndex(app.currentItem.value), 7);
assert.equal(app.movingItemId.value, null);
app.zoom.value = 3;
await nextTick();
assert.equal(JSON.parse(storage.get('title-studio-v3')).ui.zoom, 3);
const latest = JSON.parse(storage.get('title-studio-v3'));
app.pendingBackup.value = latest;
app.loadBackup();
await nextTick();
app.selectCard(firstPlacement);
assert.equal(app.current.value.style, 'block');
assert.equal(app.slotIndex(app.currentItem.value), 7);
app.printSource.value = 'composition';
assert.ok(
  app
    .printJob()
    .pages.flat()
    .some(({ card }) => app.svg(card).includes('#324d70')),
);
app.saveEverything();
await nextTick();
const savedData = JSON.parse(await downloaded.at(-1).text());
assert.ok(savedData.collections.length);
assert.ok(savedData.compositions.length);
assert.equal('versions' in savedData, false);
assert.equal(storage.has('title-studio-versions'), false);
console.log(
  'PASS: selective composition, physical layout, print sources, full/scoped restore, undo, collections, 1,000-row import, pagination and filters',
);

// --- Diseños personalizados y compatibilidad del campo único de artista ---
const rendered = vm.runInNewContext(
  `makeSvg(normalize({style:'brush', artist:'MIGUEL RÍOS', a:'EL RIO', b:'VUELVO A GRANADA'}), {width:76, height:38, rpm:'45 RPM'})`,
  context,
);
assert.match(rendered, /fill="#005bbb">EL RIO/);
assert.match(rendered, /fill="#111111">MIGUEL RÍOS/);
assert.ok(rendered.indexOf('>EL RIO</text>') < rendered.indexOf('>MIGUEL RÍOS</text>'));
assert.ok(rendered.indexOf('>MIGUEL RÍOS</text>') < rendered.indexOf('>VUELVO A GRANADA</text>'));
assert.doesNotMatch(rendered, /stroke="/);
assert.doesNotMatch(rendered, />HIT TUNES</);
assert.doesNotMatch(rendered, />45 RPM</);
const oldArtist = vm.runInNewContext(
  `normalize({artist:'Artista A', artistB:'Artista B'})`,
  context,
);
assert.equal(oldArtist.artist, 'Artista A');
assert.equal(oldArtist.artistB, 'Artista B');
for (const t of app.templates) {
  const svg = app.svg({ ...app.cards.value[0], style: t.id });
  assert.doesNotMatch(svg, /<rect[^>]*width="300"[^>]*stroke=/);
}
// Los nuevos atributos viven en cada posición, no en el disco compartido.
app.useTemplate(app.templates.find((t) => t.id === 'brush'));
app.current.value.artistInk = '#663399';
app.current.value.artistFont = 'DM Sans';
assert.equal(app.currentItem.value.appearance.artistInk, '#663399');
assert.notEqual(foreign.artistInk, '#663399');
assert.equal(app.currentItem.value.appearance.artistFont, 'DM Sans');
console.log(
  'PASS: custom layouts, separate inks, no outer frames, shared artist field and independent appearance',
);

// --- Anotaciones: alta sin composición, artistas A/B, lotes y hojas reversibles ---
app.view.value = 'collection';
const beforeNew = app.cards.value.length,
  beforePlaces = app.composition.value.items.length;
app.openNewDisc();
assert.equal(app.cards.value.length, beforeNew);
app.draft.value.artist = 'Artista de prueba A';
app.draft.value.artistB = 'Artista de prueba B';
app.draft.value.a = 'Canción de prueba A';
app.draft.value.b = 'Canción de prueba B';
app.saveCardEditor();
await nextTick();
assert.equal(app.cards.value.length, beforeNew + 1);
assert.equal(app.composition.value.items.length, beforePlaces);
const createdDisc = app.cards.value.at(-1);
assert.equal(createdDisc.artistB, 'Artista de prueba B');
assert.match(app.svg(createdDisc), /Artista de prueba A \/ Artista de prueba B/);
assert.equal(vm.runInNewContext(`normalize({artist:'AC/DC'}).artist`, context), 'AC/DC');
assert.equal(vm.runInNewContext(`normalize({artist:'Uno / Dos'}).artistB`, context), 'Dos');
assert.equal(vm.runInNewContext(`normalize({size:120}).titlePx`, context), 24);

app.newComposition();
app.view.value = 'compose';
app.settings.value = {
  ...app.settings.value,
  paper: 'A4',
  orientation: 'portrait',
  width: 76,
  height: 38,
  gap: 4,
  margin: 10,
};
await nextTick();
const sourceDiscs = app.cards.value.slice(0, 6);
app.addToComposition(sourceDiscs.slice(0, 3).map((c) => c.id));
await nextTick();
assert.equal(app.composition.value.items.length, 3);
app.printSource.value = 'composition';
const centered = app.printJob();
assert.equal(centered.pages[0][0].x, 27);
assert.equal(centered.pages[0][1].x, 107);
assert.equal(centered.pages[0][0].y, 10); // No centrar verticalmente.
assert.equal(app.composition.value.items[0].x, 10); // No reescribir los huecos guardados.
app.addSheet();
await nextTick();
assert.equal(app.composePage.value, 1);
app.addToComposition(sourceDiscs.slice(3, 5).map((c) => c.id));
await nextTick();
assert.equal(app.composition.value.items.filter((i) => i.page === 1).length, 2);
app.addSheet();
app.addToComposition([sourceDiscs[5].id]);
await nextTick();
app.composePage.value = 1;
await nextTick();
const discsBeforeDelete = app.cards.value.length;
app.deleteSheet();
await nextTick();
assert.equal(app.gridPages.value, 2);
assert.equal(app.composition.value.items.length, 4);
assert.equal(app.cards.value.length, discsBeforeDelete);
assert.equal(app.composition.value.items.find((i) => i.cardId === sourceDiscs[5].id).page, 1);
app.undo();
await nextTick();
assert.equal(app.gridPages.value, 3);
assert.equal(app.composition.value.items.length, 6);
app.printSource.value = 'selected';
const singlePrint = app.printJob();
assert.equal(singlePrint.pages[0][0].x, 67);
assert.equal(singlePrint.pages[0][0].y, 10);
const hiddenMetadata = app.svg({
  ...createdDisc,
  category: 'JAZZ',
  rpm: '78 RPM',
  number: 'Z99',
  titlePx: 24,
  showGenre: false,
  showRpm: false,
  showNumber: false,
});
assert.doesNotMatch(hiddenMetadata, />JAZZ<|>78 RPM<|>Z99</);
const onlyGenre = app.svg({
  ...createdDisc,
  category: 'JAZZ',
  rpm: '78 RPM',
  number: 'Z99',
  showGenre: true,
  showRpm: false,
  showNumber: false,
});
assert.match(onlyGenre, />JAZZ</);
assert.doesNotMatch(onlyGenre, />78 RPM<|>Z99</);
console.log(
  'PASS: disc-only creation, A/B artists, batch insertion, reversible sheet deletion, horizontal-only centering and metadata toggles',
);

// --- Revisión 7.0.8: estilos independientes, columnas y edición uniforme ---
assert.equal(vm.runInNewContext(`normalize({}).rpm`, context), '45 RPM');
assert.equal(vm.runInNewContext(`normalize({rpm:'78 RPM'}).rpm`, context), '78 RPM');
assert.deepEqual([...app.visibleColumns.value.map((c) => c.key)], ['artist', 'artistB', 'a', 'b']);
app.columnKeys.value.push('rpm');
await nextTick();
assert.ok(JSON.parse(storage.get('title-studio-v3')).ui.columnKeys.includes('rpm'));
app.columnKeys.value = ['artist', 'artistB', 'a', 'b'];
app.newComposition();
app.view.value = 'compose';
await nextTick();
const styleSources = app.cards.value.slice(0, 3);
app.addToComposition(styleSources.map((c) => c.id));
await nextTick();
app.selectCard(app.composition.value.items[0].id);
const sourceBeforeStyles = JSON.stringify(styleSources);
const previewBefore = app.templatePreview(
  app.templates.find((t) => t.id === 'ribbon'),
  app.current.value,
);
app.openStyle(false);
app.useTemplate(app.templates.find((t) => t.id === 'brush'));
assert.equal(
  app.templatePreview(
    app.templates.find((t) => t.id === 'ribbon'),
    app.current.value,
  ),
  previewBefore,
);
assert.equal(JSON.stringify(styleSources), sourceBeforeStyles);
app.current.value.category = 'JAZZ';
app.current.value.showGenre = false;
app.current.value.showRpm = false;
app.current.value.showNumber = false;
app.useTemplate(app.templates.find((t) => t.id === 'inverse'));
assert.equal(app.current.value.showGenre, false);
assert.doesNotMatch(app.svg(app.current.value), />JAZZ<|>45 RPM</);
assert.doesNotMatch(
  app.templatePreview(
    app.templates.find((t) => t.id === 'brush'),
    app.current.value,
  ),
  />JAZZ<|>45 RPM</,
);
const inverseSvg = app.svg({
  ...app.current.value,
  artist: 'ARTISTA EN NEGATIVO',
  artistB: '',
  paper: '#ffffff',
});
assert.match(inverseSvg, /fill="#ffffff">ARTISTA EN NEGATIVO/);
app.styleDialog.value = false;
const placesBeforeAll = JSON.stringify(app.composition.value.items);
app.openStyleAll();
app.useTemplate(app.templates.find((t) => t.id === 'block'));
assert.equal(JSON.stringify(app.composition.value.items), placesBeforeAll);
app.applyAll();
assert.ok(app.composition.value.items.every((item) => item.appearance.style === 'block'));
assert.notEqual(
  app.composition.value.items[0].appearance,
  app.composition.value.items[1].appearance,
);
context.innerWidth = 1440;
app.editCard();
assert.equal(app.editorDialog.value, true);
app.editorDialog.value = false;
app.selectCard(app.currentItem.value.id);
app.actionCardId.value = app.currentItem.value.id;
app.dismissCardActions({ target: { closest: () => ({}) } });
assert.equal(app.actionCardId.value, app.currentItem.value.id);
app.dismissCardActions({ target: { closest: () => null } });
assert.equal(app.actionCardId.value, null);

// El mismo temporizador y la misma captura del gesto que usa el navegador.
app.addSheet();
app.composePage.value = 0;
await nextTick();
const dragItem = app.composition.value.items[0];
const beforeDragIndex = app.slotIndex(dragItem);
const listeners = new Map(),
  timers = new Map();
let timerId = 0,
  captured = false,
  released = false;
context.setTimeout = (fn, delay) => {
  const id = ++timerId;
  timers.set(id, { fn, delay });
  return id;
};
context.clearTimeout = (id) => timers.delete(id);
context.window.addEventListener = (name, fn) => listeners.set(name, fn);
context.window.removeEventListener = (name) => listeners.delete(name);
const rect = { left: 100, right: 500, top: 100, bottom: 660, width: 400, height: 560 };
context.document.querySelectorAll = () => [{ getBoundingClientRect: () => rect }];
const capture = {
  setPointerCapture() {
    captured = true;
  },
  hasPointerCapture: () => true,
  releasePointerCapture() {
    released = true;
  },
};
const element = {
  closest: (selector) => (selector === '.canvas' ? capture : element),
  classList: { add() {}, remove() {} },
};
app.dragStart(
  {
    pointerType: 'mouse',
    button: 0,
    target: { closest: () => null },
    currentTarget: element,
    clientX: 220,
    clientY: 160,
    pointerId: 1,
  },
  dragItem,
);
listeners.get('pointermove')({ pointerId: 1, clientX: 495, clientY: 190, preventDefault() {} });
assert.equal(captured, true);
assert.equal(app.dragEdge.value, 1);
const pageTimer = [...timers.values()].find((timer) => timer.delay === 650);
assert.ok(pageTimer);
pageTimer.fn();
await nextTick();
assert.equal(app.composePage.value, 1);
assert.equal(dragItem.page, 1);
listeners.get('pointercancel')({ pointerId: 1, type: 'pointercancel' });
await nextTick();
assert.equal(released, true);
assert.equal(app.dragActive.value, false);
assert.equal(app.composePage.value, 0);
assert.equal(
  app.slotIndex(app.composition.value.items.find((item) => item.id === dragItem.id)),
  beforeDragIndex,
);
assert.equal(listeners.size, 0);
assert.equal(app.moveAcrossPage(dragItem.id, -1, 0), false);
assert.equal(app.moveAcrossPage(dragItem.id, 1, 0), true);
assert.equal(app.moveAcrossPage(dragItem.id, 1, 0), false);
assert.equal(app.moveAcrossPage(dragItem.id, -1, 0), true);
console.log(
  'PASS: independent presets, metadata visibility, column persistence, bulk draft, desktop modal and pointer-drag page turning/cancel',
);

// Los valores del catálogo no reescriben discos ni posiciones existentes.
const existingAppearance = JSON.stringify(app.composition.value.items.map((i) => i.appearance));
app.editTemplateDefaults(app.templates[0]);
app.styleCard.value.ink = '#123456';
app.styleCard.value.showRpm = false;
app.finishStyle();
assert.equal(app.settings.value.templateDefaults[app.templates[0].id].ink, '#123456');
assert.equal(
  JSON.stringify(app.composition.value.items.map((i) => i.appearance)),
  existingAppearance,
);
assert.match(app.templatePreview(app.templates[0], app.current.value), /#123456/);

// En el configurador, cada color compartido actualiza la tinta y el fondo vinculados.
const linkedColors = [
  ['ink', '#315171'],
  ['artistInk', '#325272'],
  ['graphicsInk', '#335373'],
  ['paper', '#345474'],
];
const layerTools = context.StudioTemplateTools;
const linkedTemplate = layerTools.newTemplate();
linkedTemplate.id = 'custom-linked-colors';
linkedTemplate.design.elements = linkedColors.map(([role]) => ({
  ...layerTools.element(),
  text: role,
  colorRole: role,
  backgroundRole: role,
}));
app.editTemplateDefaults(linkedTemplate);
for (const [role, paint] of linkedColors) {
  app.setStyleColor(role, paint);
  const svg = app.svg(app.previewRecord(app.styleCard.value));
  assert.match(
    svg,
    new RegExp(
      'data-text-background="true"[^>]*fill="' +
        paint +
        '"[^>]*><text[^>]*fill="' +
        paint +
        '"[^>]*>' +
        role,
    ),
  );
}
app.openStyle();
app.finishStyle();
console.log('PASS: persistent template defaults preserve existing composition appearances');

// Dos hojas a la misma altura: el puntero debe escoger la segunda por su coordenada X.
context.document.querySelectorAll = () => [
  {
    dataset: { page: '0' },
    getBoundingClientRect: () => ({ ...rect, left: 100, right: 500, width: 400 }),
  },
  {
    dataset: { page: '1' },
    getBoundingClientRect: () => ({ ...rect, left: 520, right: 920, width: 400 }),
  },
];
const crossItem = app.composition.value.items[0];
app.dragStart(
  {
    button: 0,
    target: { closest: () => null },
    currentTarget: element,
    clientX: 220,
    clientY: 160,
    pointerId: 2,
  },
  crossItem,
);
listeners.get('pointermove')({ pointerId: 2, clientX: 650, clientY: 190, preventDefault() {} });
assert.equal(crossItem.page, 1, 'Arrastrar a la derecha debe entrar en la segunda hoja visible');
listeners.get('pointermove')({ pointerId: 2, clientX: 220, clientY: 190, preventDefault() {} });
assert.equal(crossItem.page, 0, 'Arrastrar a la izquierda debe volver a la primera hoja');
listeners.get('pointerup')({ pointerId: 2, type: 'pointerup' });
assert.equal(listeners.size, 0);
console.log('PASS: horizontal drag between adjacent sheets in both directions');

// Los datos conservan el texto completo; la etiqueta trunca con un tamaño constante.
const longSvg = vm.runInNewContext(
  `makeSvg(normalize({a:'Une chanson beaucoup trop longue pour une seule étiquette',titlePx:20}),{width:76,height:38,rpm:'45 RPM'})`,
  context,
);
assert.match(longSvg, /font-size="20px"/);
assert.match(longSvg, /…<\/text>/);
assert.equal(vm.runInNewContext('normalize({}).showGenre', context), false);
assert.equal(vm.runInNewContext('normalize({}).showRpm', context), false);
assert.equal(vm.runInNewContext('normalize({}).showNumber', context), false);
console.log('PASS: fixed text size, ellipsis and optional metadata hidden by default');
// El extremo derecho del grupo visible permite entrar en una hoja aún oculta.
app.composition.value.pages = 4;
app.composePage.value = 0;
app.dragStart(
  {
    button: 0,
    target: { closest: () => null },
    currentTarget: element,
    clientX: 220,
    clientY: 160,
    pointerId: 3,
  },
  crossItem,
);
listeners.get('pointermove')({ pointerId: 3, clientX: 915, clientY: 190, preventDefault() {} });
assert.equal(app.dragEdge.value, 1);
[...timers.values()]
  .filter((t) => t.delay === 650)
  .at(-1)
  .fn();
assert.equal(crossItem.page, 2);
listeners.get('pointercancel')({ pointerId: 3, type: 'pointercancel' });
const beforeBulk = app.cards.value.length;
const bulkId = app.cards.value[0].id;
app.checkedDiscs.value = [bulkId];
context.window.confirm = () => false;
app.deleteDiscs();
assert.equal(app.cards.value.length, beforeBulk);
context.window.confirm = () => true;
app.deleteDiscs();
assert.equal(app.cards.value.length, beforeBulk - 1);
assert.ok(app.compositions.value.every((c) => c.items.every((i) => i.cardId !== bulkId)));
console.log(
  'PASS: outer edge turns hidden pages; bulk deletion respects cancellation and references',
);
// El traslado conserva la identidad usada por todas las composiciones.
const transferred = app.cards.value[0];
app.collections.value.push({ id: 'destination-test', name: 'Destino', cards: [] });
app.openMove([transferred.id]);
app.moveDestination.value = 'destination-test';
app.confirmMove();
assert.ok(
  app.collections.value
    .find((c) => c.id === 'destination-test')
    .cards.some((c) => c.id === transferred.id),
);
assert.ok(!app.cards.value.some((c) => c.id === transferred.id));
assert.equal(app.moveDialog.value, false);
app.templateFilter.value = 'Todos';
assert.ok(!app.visibleTemplates.value.some((t) => t.id === 'arrows'));
assert.ok(app.visibleTemplates.value.some((t) => t.id === 'classic-box'));
console.log('PASS: collection transfer preserves identities and retired design is excluded');
// Shuffle conserva el contenido y la geometría, y excluye diseños retirados.
const beforeMix = JSON.stringify(
  app.composition.value.items.map(({ appearance, ...item }) => item),
);
const beforeRecords = JSON.stringify(app.collections.value);
app.shuffleStyles();
assert.equal(
  JSON.stringify(app.composition.value.items.map(({ appearance, ...item }) => item)),
  beforeMix,
);
assert.equal(JSON.stringify(app.collections.value), beforeRecords);
assert.ok(
  app.composition.value.items.every((i) =>
    app.templates.some((t) => !t.hidden && t.id === i.appearance.style),
  ),
);
const graphicSvg = vm.runInNewContext(
  `makeSvg(normalize({style:'brush',artist:'ARTISTA',a:'TITULO',artistInk:'#112233',ink:'#445566',graphicsInk:'#abcdef'}),{width:76,height:38,rpm:'45 RPM'})`,
  context,
);
assert.match(graphicSvg, /fill="#abcdef"/);
assert.match(graphicSvg, /fill="#112233">ARTISTA/);
assert.match(graphicSvg, /fill="#445566">TITULO/);
console.log('PASS: shuffle preserves records and positions; graphic ink is independent of text');

// Los textos de muestra no contaminan el borrador ni los datos guardados.
app.openNewDisc();
assert.equal(app.draft.value.a, '');
assert.equal(app.draft.value.artist, '');
const emptyRecord = { artist: '', artistB: '', a: '', b: '', number: '', category: '' };
const sampleRecord = app.previewRecord(emptyRecord);
assert.equal(sampleRecord.artistB, 'Artista B');
assert.equal(sampleRecord.b, 'Título de la cara B');
assert.equal(emptyRecord.a, '');
const catalogSample = app.templatePreview(app.templates[1], emptyRecord, true);
assert.match(catalogSample, />45 RPM</);
assert.match(catalogSample, />A1</);
assert.match(catalogSample, />ROCK</);
console.log('PASS: empty drafts and isolated complete template samples');

// La edición habitual de composición conserva los originales.
app.view.value = 'compose';
const textPosition = app.composition.value.items[0];
app.selectedItemId.value = textPosition.id;
app.selected.value = textPosition.cardId;
const originalDisc = app.collections.value
  .flatMap((group) => group.cards)
  .find((card) => card.id === textPosition.cardId);
const originalContent = JSON.stringify(originalDisc);
app.editCard();
app.draft.value.artist = 'Artista breve';
app.draft.value.a = 'Cara A breve';
app.draft.value.b = 'Cara B breve';
app.saveCardEditor();
await nextTick();
assert.equal(JSON.stringify(originalDisc), originalContent);
assert.match(app.svg(app.compositionCards.value[0]), />Artista breve</);
assert.match(app.svg(app.compositionCards.value[0]), />Cara A breve</);
assert.match(app.svg(app.compositionCards.value[0]), />Cara B breve</);
app.shuffleStyles();
assert.equal(textPosition.text.a, 'Cara A breve');
app.editCard();
assert.equal(app.draft.value.a, 'Cara A breve');
app.draft.value.a = 'Cambio cancelado';
app.editorDialog.value = false;
assert.equal(textPosition.text.a, 'Cara A breve');
app.duplicateInComposition();
app.saveCardEditor();
const copiedTextPosition = app.composition.value.items.at(-1);
assert.equal(copiedTextPosition.text.a, 'Cara A breve');
assert.notEqual(copiedTextPosition.text, textPosition.text);
app.selectedItemId.value = textPosition.id;
app.selected.value = textPosition.cardId;
app.editCard();
for (const key of ['artist', 'artistB', 'a', 'b']) app.draft.value[key] = originalDisc[key] || '';
app.saveCardEditor();
assert.deepEqual(Object.keys(textPosition.text), []);
assert.equal(JSON.stringify(originalDisc), originalContent);

// Compatibilidad con los textos centrales guardados en 7.2.0.
textPosition.text = { artist: 'Central anterior', a: 'Título anterior' };
app.editCard();
assert.equal(app.draft.value.artist, 'Central anterior');
assert.equal(app.draft.value.artistB, '');
assert.equal(app.draft.value.a, 'Título anterior');
app.saveCardEditor();
assert.equal(textPosition.text.artistA, 'Central anterior');
assert.equal(JSON.stringify(originalDisc), originalContent);

// Igual número de letras, distinto ancho real; la fuente y el tamaño importan.
const metrics = (font, px, value, style = 'block') =>
  vm.runInNewContext(
    `labelField({font:${JSON.stringify(font)},titlePx:${px},a:${JSON.stringify(value)},style:${JSON.stringify(style)}},'a',{width:76,height:38})`,
    context,
  );
assert.equal(metrics('Georgia', 20, 'iiiiiiiiiiiiiiiiiiii').truncated, false);
assert.equal(metrics('Georgia', 20, 'WWWWWWWWWWWWWWWWWWWW').truncated, true);
assert.equal(metrics('Oswald', 20, 'WWWWWWWWWWWWWWWWWWWW').truncated, false);
assert.equal(metrics('Georgia', 12, 'WWWWWWWWWWWWWWWWWWWW').truncated, false);
const fitted = metrics('Georgia', 20, 'WWWWWWWWWWWWWWWWWWWW');
assert.equal(
  vm.runInNewContext(
    `measureLabelText(${JSON.stringify(fitted.text)},'Georgia',20) <= 280`,
    context,
  ),
  true,
);
app.editCard();
app.draft.value.style = 'block';
app.draft.value.font = 'Georgia';
app.draft.value.titlePx = 20;
app.draft.value.a = 'WWWWWWWWWWWWWWWWWWWW';
assert.equal(app.editorOverflow.value.a, true);
app.draft.value.titlePx = 12;
assert.equal(app.editorOverflow.value.a, false);
app.editorDialog.value = false;
console.log(
  'PASS: integrated editing preserves originals; clipping uses glyphs, font, size and layout',
);

// --- Plantillas propias: catálogo, composición, copias e independencia de posiciones ---
app.view.value = 'templates';
const designTools = context.StudioTemplateTools;
const ownTemplate = designTools.newTemplate();
ownTemplate.name = 'Mi diseño comprobado';
app.saveTemplateDesign(ownTemplate);
await nextTick();
const catalogOwn = app.templates.find((t) => t.name === ownTemplate.name);
assert.ok(catalogOwn.id.startsWith('custom-'));
assert.equal(app.visibleTemplates.value.length, 1);
app.view.value = 'compose';
app.selectedItemId.value = app.composition.value.items[0].id;
app.selected.value = app.composition.value.items[0].cardId;
app.openStyle();
app.useTemplate(catalogOwn);
app.finishStyle();
await nextTick();
const appliedDesign = app.composition.value.items[0].appearance.customDesign;
// La vista previa copia el proxy: las capas de la posición deben sobrevivir al spread.
const modalCard = app.previewRecord(app.styleCard.value);
assert.equal(modalCard.customDesign.elements.length, 3);
assert.equal(
  JSON.stringify(modalCard.customDesign),
  JSON.stringify(app.compositionCards.value[0].customDesign),
);
assert.equal(app.svg(modalCard), app.svg(app.previewRecord(app.compositionCards.value[0])));
// El color de artista no puede teñir el papel, ni siquiera en copias antiguas.
appliedDesign.elements[1].colorRole = 'paper';
delete appliedDesign.elements[1].backgroundRole;
const paperBeforeArtistEdit = app.styleCard.value.paper;
app.setStyleColor('artistInk', '#ab12cd');
assert.equal(app.styleCard.value.paper, paperBeforeArtistEdit);
assert.equal(app.styleCard.value.customDesign.elements[1].colorRole, 'artistInk');
assert.match(app.svg(app.previewRecord(app.styleCard.value)), /fill="#ab12cd"/);

assert.equal(appliedDesign.elements.length, 3);
assert.notEqual(appliedDesign, catalogOwn.design);
const beforeDesignEdit = JSON.stringify(appliedDesign);
const editedTemplate = designTools.clone(catalogOwn);
editedTemplate.design.elements[0].x = 30;
app.saveTemplateDesign(editedTemplate);
await nextTick();
assert.equal(JSON.stringify(appliedDesign), beforeDesignEdit);
const customBackup = JSON.parse(storage.get('title-studio-v3'));
assert.equal(customBackup.settings.customTemplates[0].design.elements[0].x, 30);
assert.ok(app.svg(app.compositionCards.value[0]).includes('viewBox='));
const beforeCustomRestore = JSON.stringify(
  designTools.normalizeDesign(app.composition.value.items[0].appearance.customDesign),
);
app.pendingBackup.value = customBackup;
app.loadBackup();
await nextTick();
assert.equal(
  JSON.stringify(app.composition.value.items[0].appearance.customDesign),
  beforeCustomRestore,
);
assert.equal(app.settings.value.customTemplates[0].id, catalogOwn.id);
app.view.value = 'templates';
const savedOwn = app.settings.value.customTemplates[0];
app.editTemplateDefaults(savedOwn);
assert.equal(app.styleDialog.value, true);
assert.equal(app.designerDialog.value, false);
assert.equal(app.styleCard.value.customDesign.elements[0].x, 30);
app.setStyleColor('ink', '#654321');
app.styleCard.value.titlePx = 24;
app.finishStyle();
const ownDefaults = app.settings.value.templateDefaults[catalogOwn.id];
assert.equal(ownDefaults.ink, '#654321');
assert.equal(ownDefaults.customDesign, undefined);
app.editTemplateDefaults(savedOwn);
assert.equal(app.styleCard.value.titlePx, 24);
assert.match(app.svg(app.previewRecord(app.styleCard.value)), /fill="#654321"/);
app.finishStyle();
app.openStyle(true);
app.useTemplate(savedOwn);
assert.equal(app.styleCard.value.ink, '#654321');
assert.equal(app.styleCard.value.titlePx, 24);
assert.equal(app.styleCard.value.customDesign.elements[0].x, 30);
app.finishStyle();
app.openTemplateDesigner(savedOwn);
assert.equal(app.designerDialog.value, true);
assert.equal(app.designerInitial.value.id, catalogOwn.id);
assert.equal(app.designerInitial.value.ink, '#654321');
app.designerInitial.value.design.elements[0].x = 88;
assert.equal(app.settings.value.customTemplates[0].design.elements[0].x, 30);
app.designerDialog.value = false;
context.window.confirm = () => true;
app.deleteTemplateDesign(catalogOwn);
await nextTick();
assert.ok(!app.templates.some((t) => t.id === catalogOwn.id));
assert.equal(
  JSON.stringify(app.composition.value.items[0].appearance.customDesign),
  beforeCustomRestore,
);
app.printSource.value = 'composition';
assert.ok(
  app
    .printJob()
    .pages.flat()
    .some(({ card }) => app.svg(card).includes('viewBox=')),
);
console.log('PASS: custom templates persist, apply, print and keep existing positions independent');

// El lápiz convierte todos los diseños integrados sin tocar catálogo ni posiciones.
const unchangedRecords = JSON.stringify(app.collections.value);
const unchangedCompositions = JSON.stringify(app.compositions.value);
for (const template of app.templates.filter((t) => !t.hidden && !t.design)) {
  const source = JSON.stringify(template);
  app.openTemplateDesigner(template);
  assert.equal(app.designerDialog.value, true);
  const draftDesign = app.designerInitial.value;
  assert.equal(draftDesign.id, '');
  assert.equal(draftDesign.name, template.name + ' (copia)');
  for (const field of ['artist', 'a', 'b', 'category', 'rpm', 'number'])
    assert.ok(
      draftDesign.design.elements.some((e) => e.type === 'text' && e.field === field),
      template.id + ' / ' + field,
    );
  assert.ok(draftDesign.design.elements.some((e) => ['svg', 'rect', 'ellipse'].includes(e.type)));
  assert.equal(JSON.stringify(template), source);
  app.designerDialog.value = false;
}
assert.equal(JSON.stringify(app.collections.value), unchangedRecords);
assert.equal(JSON.stringify(app.compositions.value), unchangedCompositions);
console.log('PASS: all built-in templates load into the visual editor as independent layers');

// La paleta forma parte del proyecto: persiste y se recupera con el resto de ajustes.
app.savePaletteColor('#AB12CD');
app.savePaletteColor('#ab12cd');
await nextTick();
assert.ok(app.activePalette.value.includes('#ab12cd'));
assert.ok(app.activePalette.value.includes('#ff0000'));
assert.equal(
  app.activePalette.value.includes('#b9553b'),
  false,
  'Los tonos de plantillas no se incorporan automáticamente',
);
assert.equal(app.settings.value.colorPalette.filter((color) => color === '#ab12cd').length, 1);
const paletteBackup = JSON.parse(storage.get('title-studio-v3'));
assert.ok(paletteBackup.settings.colorPalette.includes('#ab12cd'));
app.settings.value.colorPalette = [];
app.pendingBackup.value = paletteBackup;
app.loadBackup();
await nextTick();
assert.ok(app.settings.value.colorPalette.includes('#ab12cd'));
console.log('PASS: active palette is shared, deduplicated and included in project backups');

// El orden antiguo se adapta sin invertir la creación de nuevos colores.
const beforePaletteRecords = JSON.stringify(app.collections.value);
const beforePalettePositions = JSON.stringify(app.compositions.value);
app.settings.value.colorPalette = ['#222abc', '#111abc'];
delete app.settings.value.colorPaletteOrder;
assert.deepEqual(Array.from(app.activePalette.value.slice(-2)), ['#111abc', '#222abc']);
app.savePaletteColor('#333abc');
app.savePaletteColor('#111abc');
assert.deepEqual(Array.from(app.settings.value.colorPalette), ['#111abc', '#222abc', '#333abc']);
app.removePaletteColor('#222ABC');
assert.deepEqual(Array.from(app.settings.value.colorPalette), ['#111abc', '#333abc']);
assert.equal(JSON.stringify(app.collections.value), beforePaletteRecords);
assert.equal(JSON.stringify(app.compositions.value), beforePalettePositions);
assert.equal(app.activePalette.value[0], 'transparent');
await nextTick();
assert.equal(JSON.parse(storage.get('title-studio-v3')).settings.colorPaletteOrder, 'oldest-first');

// El fondo de texto viaja con la copia de la posición y la salida impresa.
const backgroundTemplate = designTools.newTemplate();
backgroundTemplate.name = 'Fondo comprobado';
backgroundTemplate.design.elements[1].background = '#ff0000';
app.saveTemplateDesign(backgroundTemplate);
app.view.value = 'compose';
app.selectedItemId.value = app.composition.value.items[0].id;
app.selected.value = app.composition.value.items[0].cardId;
app.openStyle();
app.useTemplate(app.templates.find((template) => template.name === 'Fondo comprobado'));
app.finishStyle();
await nextTick();
assert.equal(
  app.composition.value.items[0].appearance.customDesign.elements[1].background,
  '#ff0000',
);
assert.match(app.svg(app.compositionCards.value[0]), /data-text-background/);
app.printSource.value = 'composition';
assert.ok(
  app
    .printJob()
    .pages.flat()
    .some(({ card }) => app.svg(card).includes('data-text-background')),
);
const backgroundBackup = JSON.parse(storage.get('title-studio-v3'));
assert.equal(
  backgroundBackup.compositions.find(
    (composition) => composition.id === app.activeComposition.value,
  ).items[0].appearance.customDesign.elements[1].background,
  '#ff0000',
);
console.log(
  'PASS: custom color chronology, deletion isolation and per-layer backgrounds survive print and backup',
);

// Una copia anterior conserva su posición lógica y adquiere un perfil propio.
const legacyMachineBackup = JSON.parse(storage.get('title-studio-v3'));
delete legacyMachineBackup.settings.jukeboxes;
Object.assign(legacyMachineBackup.settings, {
  width: 80.2,
  height: 25.2,
  paper: 'A4',
  orientation: 'portrait',
  margin: 10,
  gap: 0,
  jukeboxModel: '1455-D',
  holderMask: true,
});
const migrationRecord = legacyMachineBackup.collections.flatMap((group) => group.cards)[0];
legacyMachineBackup.compositions = [
  {
    id: 'legacy-machine-composition',
    name: 'Composición anterior',
    items: [{ id: 'legacy-position', cardId: migrationRecord.id, page: 1, x: 90.2, y: 35.2 }],
  },
];
legacyMachineBackup.activeComposition = 'legacy-machine-composition';
app.pendingBackup.value = legacyMachineBackup;
app.loadBackup();
await nextTick();
assert.equal(app.effectiveSettings.value.mask, 'trapezoid');
assert.equal(app.effectiveSettings.value.width, 80);
assert.deepEqual(
  Array.from(['page', 'x', 'y'], (key) => app.composition.value.items[0][key]),
  [1, 90, 10],
);
assert.equal(app.slotIndex(app.composition.value.items[0]), 23);
app.selectJukebox('');
Object.assign(app.jukeboxDraft.value, {
  name: 'Rectangular',
  width: 70,
  height: 30,
  mask: 'rectangle',
});
app.saveJukebox();
app.newComposition(app.editingJukeboxId.value);
await nextTick();
assert.equal(app.printJob().s.width, 70);
assert.equal(app.printJob().s.inset, 4);
app.activeComposition.value = 'legacy-machine-composition';
await nextTick();
assert.equal(app.printJob().s.width, 80);
assert.equal(app.composition.value.items[0].x, 90);
console.log('PASS: legacy Rock-Ola migration and independent composition profiles');

// Orden natural entre hojas, sin tocar huecos ni personalizaciones.
app.newComposition();
await nextTick();
const [discTen, discTwo, discThree] = app.collections.value.flatMap((group) => group.cards);
discTen.number = 'B10';
discTwo.number = 'B2';
discThree.number = 'B3';
app.addToComposition([discTen.id, discTwo.id, discThree.id]);
const [ten, two, three] = app.composition.value.items;
app.moveItem(three.id, app.printCols.value * app.printRows.value + 3);
ten.text = { a: 'Título de esta posición' };
ten.titleOffsets = { a: -2, artistCenter: 4 };
ten.appearance.ink = '#224466';
two.text = { artistCenter: 'Artista de esta posición' };
two.appearance.artistPx = 29;
await nextTick();
const occupiedSlots = Array.from(app.composition.value.items, app.slotIndex);
const originalDiscs = JSON.stringify(app.collections.value);
app.sortCompositionCards();
await nextTick();
assert.deepEqual(
  Array.from(app.compositionCards.value, (card) => card.number),
  ['B2', 'B3', 'B10'],
);
assert.deepEqual(Array.from(app.composition.value.items, app.slotIndex), occupiedSlots);
assert.equal(app.composition.value.items[2].id, ten.id);
assert.equal(app.composition.value.items[2].titleOffsets.artistCenter, 4);
app.selectedItemId.value = ten.id;
app.resetCompositionCards(false);
await nextTick();
assert.equal(ten.appearance.ink, discTen.ink);
assert.equal(ten.text, undefined);
assert.equal(ten.titleOffsets, undefined);
assert.equal(two.appearance.artistPx, 29);
app.undo();
await nextTick();
assert.equal(app.composition.value.items[2].text.a, 'Título de esta posición');
app.resetCompositionCards(true);
await nextTick();
assert.ok(app.composition.value.items.every((item) => !item.text && !item.titleOffsets));
assert.deepEqual(Array.from(app.composition.value.items, app.slotIndex), occupiedSlots);
assert.equal(JSON.stringify(app.collections.value), originalDiscs);
console.log(
  'PASS: natural ordering preserves occupied slots and individual/batch reset supports undo',
);
