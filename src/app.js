const { createApp, ref, computed, watch } = Vue;
// --- Diseños disponibles y campos del disco ---
const templates = [
  {
    id: 'arrows',
    font: 'Oswald',
    hidden: true,
    name: 'Classic Arrows',
    group: 'Clásicos',
    description: 'Flechas junto al artista',
    ink: '#a44736',
    paper: '#fff9e9',
  },
  {
    id: 'ribbon',
    font: 'DM Sans',
    name: 'Ribbon No. 45',
    group: 'Clásicos',
    description: 'Cinta en negativo con remates',
    ink: '#36776b',
    paper: '#f6f5e7',
  },
  {
    id: 'block',
    font: 'Space Grotesk',
    name: 'Midnight Block',
    group: 'Clásicos',
    description: 'Líneas gruesas y contraste',
    ink: '#324d70',
    paper: '#f5f3e9',
  },
  {
    id: 'stars',
    font: 'Playfair Display',
    name: 'Starlight',
    group: 'Vintage',
    description: 'Estrellas de los cincuenta',
    ink: '#ac8234',
    paper: '#fff9e8',
  },
  {
    id: 'stamp',
    font: 'Permanent Marker',
    name: 'The Hit Parade',
    group: 'Vintage',
    description: 'Sello y personalidad',
    ink: '#b84b38',
    paper: '#fff4d9',
  },
  {
    id: 'lines',
    font: 'DM Sans',
    name: 'Studio Lines',
    group: 'Minimalistas',
    description: 'Líneas limpias',
    ink: '#293e39',
    paper: '#fffdf4',
  },
  {
    id: 'two',
    font: 'Playfair Display',
    name: 'Two Artists',
    group: 'Clásicos',
    description: 'Dos artistas separados por /',
    ink: '#5e5779',
    paper: '#f8f3ed',
  },
  {
    id: 'mono',
    font: 'monospace',
    name: 'Typewriter',
    group: 'Minimalistas',
    description: 'El ritmo de la tipografía',
    ink: '#3b4140',
    paper: '#f4efdf',
  },
  {
    id: 'brush',
    name: 'Pincel · El Río',
    group: 'Vintage',
    description: 'Canciones azules y artista central con trazos laterales',
    ink: '#005bbb',
    artistInk: '#111111',
    paper: '#ffffff',
    font: 'Trade Winds',
    showMeta: true,
  },
  {
    id: 'inverse',
    name: 'Artista en negativo',
    group: 'Clásicos',
    description: 'Cartela central oscura y letras claras',
    ink: '#28548a',
    artistInk: '#172d44',
    paper: '#ffffff',
    font: 'Oswald',
  },
  {
    id: 'pill',
    name: 'Pill Line',
    group: 'Minimalistas',
    description: 'Cápsula central y líneas continuas',
    ink: '#234b43',
    artistInk: '#234b43',
    paper: '#fbfbf4',
    font: 'DM Sans',
  },
  {
    id: 'chevron',
    name: 'Broadway Chevron',
    group: 'Vintage',
    description: 'Banda geométrica y chevrones',
    ink: '#b24231',
    artistInk: '#743322',
    paper: '#fff8eb',
    font: 'Space Grotesk',
  },
  {
    id: 'classic-box',
    name: 'Cartela clásica',
    group: 'Clásicos',
    description: 'Banda central y cartela blanca',
    font: 'Oswald',
    ink: '#175d39',
    artistInk: '#175d39',
    paper: '#ffffff',
  },
  {
    id: 'out-ribbon',
    name: 'Cinta exterior',
    group: 'Clásicos',
    description: 'Remates en punta y centro abierto',
    font: 'Space Grotesk',
    ink: '#b52b37',
    artistInk: '#b52b37',
    paper: '#fffdf5',
  },
  {
    id: 'notes',
    name: 'Notas de jukebox',
    group: 'Clásicos',
    description: 'Notas musicales a ambos lados',
    font: 'DM Sans',
    ink: '#214c8c',
    artistInk: '#214c8c',
    paper: '#ffffff',
  },
  {
    id: 'retro-stamp',
    name: 'Sello Rock',
    group: 'Vintage',
    description: 'Sello lateral y canciones en franjas claras',
    font: 'Oswald',
    ink: '#303030',
    artistInk: '#303030',
    paper: '#efb36c',
  },
  {
    id: 'star-round',
    name: 'Estrella retro',
    group: 'Vintage',
    description: 'Cartela redonda y estrellas geométricas',
    font: 'Playfair Display',
    ink: '#ac286b',
    artistInk: '#ac286b',
    paper: '#fff8f0',
  },
  {
    id: 'ghosts',
    name: 'Medianoche',
    group: 'Vintage',
    description: 'Fantasmas geométricos y banda central',
    font: 'Permanent Marker',
    ink: '#222222',
    artistInk: '#222222',
    paper: '#ffffff',
  },
];
// Fuentes libres incluidas en el build; no dependen de servicios externos.
const fontOptions = [
  // Máquinas de escribir: variantes clásicas, limpias y desgastadas.
  {
    value: 'Courier Prime',
    label: 'Courier Prime · Máquina clásica',
    keywords: 'typewriter máquina de escribir',
  },
  {
    value: 'Cutive Mono',
    label: 'Cutive Mono · Máquina fina',
    keywords: 'typewriter máquina de escribir',
  },
  {
    value: 'Special Elite',
    label: 'Special Elite · Máquina desgastada',
    keywords: 'typewriter máquina de escribir',
  },
  {
    value: 'IBM Plex Mono',
    label: 'IBM Plex Mono · Máquina moderna',
    keywords: 'typewriter máquina de escribir',
  },
  { value: 'Trade Winds', label: 'Trade Winds · Pincel desgastado' },
  { value: 'Permanent Marker', label: 'Permanent Marker · Rotulador' },
  { value: 'DM Sans', label: 'DM Sans · Moderna y limpia' },
  { value: 'Space Grotesk', label: 'Space Grotesk · Geométrica' },
  { value: 'Oswald', label: 'Oswald · Condensada' },
  { value: 'Playfair Display', label: 'Playfair Display · Editorial' },
  { value: 'Georgia', label: 'Georgia · Clásica' },
  { value: 'Arial', label: 'Arial · Sans' },
  { value: 'monospace', label: 'Monoespaciada' },
];
// La etiqueta combina los artistas de ambas caras si la posición no personaliza el texto central.
const artistName = (c) =>
  c.artistCenter ??
  [c.artist, c.artistB]
    .map((name) => String(name || '').trim())
    .filter(Boolean)
    .join(' / ');
const columns = [
  { key: 'number', label: 'Selección' },
  { key: 'artist', label: 'Artista A' },
  { key: 'artistB', label: 'Artista B' },
  { key: 'a', label: 'Canción A' },
  { key: 'b', label: 'Canción B' },
  { key: 'category', label: 'Estilo musical' },
  { key: 'rpm', label: 'Velocidad' },
  { key: 'label', label: 'Sello' },
  { key: 'year', label: 'Año' },
];
const uid = () => globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random();
const selectionText = (value) => String(value ?? '').trim();
const selectionKey = (value) => selectionText(value).toUpperCase();
function selectionAllocator(records) {
  const reserved = new Set(records.map((record) => selectionKey(record.number)));
  let next = 1;
  return () => {
    while (reserved.has('A' + next)) next++;
    const number = 'A' + next++;
    reserved.add(number);
    return number;
  };
}
function fillMissingSelections(records, existing = []) {
  // Reserva también los números explícitos que aparecen más adelante en el lote.
  const allocate = selectionAllocator([...existing, ...records]);
  let changed = false;
  for (const record of records) {
    if (selectionKey(record.number)) continue;
    record.number = allocate();
    changed = true;
  }
  return changed;
}
function selectionConflict(number, record) {
  return `La selección ${number} ya está asignada a ${record.artist || record.a || 'otro disco'}.`;
}
function prepareImportedSelections(records, existing) {
  const owners = new Map(existing.map((record) => [selectionKey(record.number), record]));
  for (const record of records) {
    const key = selectionKey(record.number);
    if (!key) continue;
    if (owners.has(key))
      throw Error(selectionConflict(selectionText(record.number), owners.get(key)));
    owners.set(key, record);
  }
  fillMissingSelections(records, existing);
}
// Completa los campos y conserva los nombres de estilo de las copias antiguas.
const normalize = (c) => {
  const style =
    { classic: 'arrows', mint: 'ribbon', midnight: 'block' }[c.style] || c.style || 'classic-box';
  const t = templates.find((t) => t.id === style) || templates[0];
  const catalog = c.catalog && globalThis.StudioCatalog.normalize(c.catalog);
  const parts =
    !c.artistB && !catalog ? String(c.artist || '').split(/\s+\/\s+/) : [c.artist || ''];
  return {
    id: uid(),
    artist: '',
    a: '',
    b: '',
    artistB: '',
    category: 'HIT TUNES',
    label: '',
    year: '',
    rpm: '45 RPM',
    size: 100,
    font: t.font || 'Georgia',
    artistFont: '',
    artistSize: 100,
    artistInk: t.artistInk || '#202020',
    showMeta: false,
    ...c,
    catalog,
    style,
    number: selectionText(c.number),
    rpm: c.rpm || '45 RPM',
    artist: parts[0],
    artistB: c.artistB || parts.slice(1).join(' / '),
    titlePx: c.titlePx ?? (20 * (+c.size || 100)) / 100,
    artistPx: c.artistPx ?? (19 * (+c.artistSize || 100)) / 100,
    showGenre: c.showGenre ?? c.showMeta === true,
    showRpm: c.showRpm ?? c.showMeta === true,
    showNumber: c.showNumber ?? c.showMeta === true,
    ink: c.ink || t.ink,
    paper: c.paper || t.paper,
  };
};
// Datos de ejemplo: solo se usan cuando el navegador no tiene un proyecto guardado.
const demo = [
  ['ELVIS PRESLEY', 'Jailhouse Rock', 'Treat Me Nice', 'ROCK & ROLL', 'arrows'],
  ['CHUCK BERRY', 'Johnny B. Goode', 'Around and Around', 'HIT TUNES', 'ribbon'],
  ['THE PLATTERS', 'Only You', 'The Great Pretender', 'OLD FAVORITES', 'block'],
  ['LITTLE RICHARD', 'Tutti Frutti', 'Long Tall Sally', 'RHYTHM & BLUES', 'stamp'],
  ['BUDDY HOLLY', 'Everyday', 'Peggy Sue', 'HIT TUNES', 'stars'],
  ['EDDIE COCHRAN', 'Summertime Blues', 'C’mon Everybody', 'ROCK & ROLL', 'lines'],
].map((v, i) =>
  normalize({ artist: v[0], a: v[1], b: v[2], category: v[3], style: v[4], number: 'A' + (i + 1) }),
);
// Los textos del usuario se escapan antes de incorporarlos al SVG.
const esc = (s) =>
  String(s ?? '').replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c],
  );
// --- Renderizado común a pantalla, exportación e impresión ---
// --- Medición compartida: el aviso y el SVG usan exactamente el mismo ajuste ---
const textMetricsCache = new Map();
let textMeasureContext;
function measureLabelMetrics(value, family, px) {
  const text = String(value || '');
  const key = family + '\0' + px + '\0' + text;
  if (textMetricsCache.has(key)) return textMetricsCache.get(key);
  if (textMeasureContext === undefined) {
    try {
      textMeasureContext = document.createElement('canvas').getContext?.('2d') || null;
    } catch {
      textMeasureContext = null;
    }
  }
  let width;
  let ascent = px * 0.85,
    descent = px * 0.25,
    middle = px * 0.25,
    central = px * 0.3;
  if (textMeasureContext) {
    const cssFamily = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui)$/.test(family)
      ? family
      : '"' + family.replace(/["\\]/g, '\\$&') + '"';
    textMeasureContext.font = '400 ' + px + 'px ' + cssFamily;
    const measured = textMeasureContext.measureText(text);
    width = Math.max(
      measured.width,
      (measured.actualBoundingBoxLeft || 0) + (measured.actualBoundingBoxRight || 0),
    );
    if (Number.isFinite(measured.actualBoundingBoxAscent)) {
      ascent = measured.actualBoundingBoxAscent;
      descent = measured.actualBoundingBoxDescent;
      // SVG centra «middle» en la altura de x y «central» en la caja de la fuente.
      middle = (textMeasureContext.measureText('x').actualBoundingBoxAscent ?? px / 2) / 2;
      if (Number.isFinite(measured.fontBoundingBoxAscent))
        central = (measured.fontBoundingBoxAscent - measured.fontBoundingBoxDescent) / 2;
    }
  } else {
    // Respaldo para exportaciones sin DOM; el navegador mide los glifos reales.
    width =
      Array.from(text).reduce(
        (sum, char) =>
          sum +
          (/\s/.test(char) ? 0.3 : /[ilI.,'!]/.test(char) ? 0.28 : /[MW@]/.test(char) ? 0.9 : 0.6),
        0,
      ) * px;
  }
  const metrics = { width, ascent, descent, middle, central };
  if (textMetricsCache.size > 4000) textMetricsCache.clear();
  textMetricsCache.set(key, metrics);
  return metrics;
}
const measureLabelText = (value, family, px) => measureLabelMetrics(value, family, px).width;
function fitLabelText(value, family, px, available) {
  const text = String(value || '');
  const result = (text, truncated) => ({
    text,
    truncated,
    ...measureLabelMetrics(text, family, px),
  });
  if (measureLabelText(text, family, px) <= available) return result(text, false);
  if (measureLabelText('…', family, px) > available) return result('', true);
  const chars = Array.from(text);
  let low = 0,
    high = chars.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = chars.slice(0, mid).join('').trimEnd() + '…';
    if (measureLabelText(candidate, family, px) <= available) low = mid;
    else high = mid - 1;
  }
  return result(chars.slice(0, low).join('').trimEnd() + '…', true);
}
function labelAvailable(style, artist) {
  if (style === 'retro-stamp') return 210;
  if (!artist) return 280;
  return (
    {
      stars: 200,
      stamp: 240,
      two: 240,
      'classic-box': 220,
      notes: 220,
      'star-round': 216,
      ghosts: 220,
      'out-ribbon': 232,
      ribbon: 252,
      chevron: 252,
      inverse: 264,
      pill: 264,
    }[style] || 280
  );
}
function labelField(card, key) {
  if (card.customDesign) {
    return { truncated: StudioTemplateTools.overflow(card, key, fitLabelText) };
  }
  const artist = key === 'artist' || key === 'artistB';
  const family = artist ? card.artistFont || card.font || 'Georgia' : card.font || 'Georgia';
  const basePx = artist
    ? (card.artistPx ?? (19 * (+card.artistSize || 100)) / 100)
    : (card.titlePx ?? (20 * (+card.size || 100)) / 100);
  const px = +basePx || 20;
  const available = labelAvailable(card.style, artist);
  return {
    ...fitLabelText(artist ? artistName(card) : card[key], family, px, available),
    family,
    px,
    available,
  };
}
// Los textos de posiciones antiguas siguen siendo compatibles.
function labelContent(record, text = {}) {
  text ||= {};
  return {
    artist: text.artistA ?? text.artist ?? record.artist,
    artistB: text.artistB ?? (text.artist !== undefined ? '' : record.artistB),
    a: text.a ?? record.a,
    b: text.b ?? record.b,
  };
}

const cardPaint = (value, fallback) => (StudioColorTools.paint(value) ? value : fallback);
const graphicInk = (c) => cardPaint(c.graphicsInk, cardPaint(c.artistInk, '#202020'));
const inverseArtist = (style) => ['ribbon', 'chevron', 'inverse'].includes(style);
function inkBackdrop(card, key) {
  const paper = cardPaint(card.paper, '#ffffff');
  if (card.customDesign) {
    const { song, artist } = StudioTemplateTools.styleTextLayers(card);
    const text = key === 'artistInk' ? artist : song;
    return text ? StudioTemplateTools.textBackdrop(text, card) : paper;
  }
  if (key === 'artistInk') {
    const graphics = graphicInk(card);
    if (inverseArtist(card.style) && graphics !== 'transparent') return graphics;
    if (card.style === 'ghosts') return StudioColorTools.blend(graphics, paper, 0.16);
  }
  return paper;
}
const rockOlaModels = [
  '1455-D',
  '1455-S',
  '1436',
  '1438',
  '1446',
  '1448',
  '1454',
  '1458',
  '1465',
  '1468 (Tempo I)',
  '1468ST (Tempo I)',
  '1475 (Tempo I)',
  '1475ST (Tempo I)',
];
const rockOlaSize = { width: 80, height: 25 };
const defaultJukeboxId = 'jukebox-default';
function normalizeJukebox(profile) {
  const jukeboxModel = rockOlaModels.includes(profile.jukeboxModel) ? profile.jukeboxModel : '';
  const width = jukeboxModel
    ? rockOlaSize.width
    : Math.max(25, Math.min(190, Number(profile.width) || 76));
  const height = jukeboxModel
    ? rockOlaSize.height
    : Math.max(12, Math.min(150, Number(profile.height) || 38));
  const mask = ['none', 'trapezoid', 'rectangle'].includes(profile.mask)
    ? profile.mask
    : profile.holderMask && jukeboxModel
      ? 'trapezoid'
      : 'none';
  return {
    id: profile.id,
    name:
      String(profile.name || 'Mi jukebox')
        .trim()
        .slice(0, 100) || 'Mi jukebox',
    jukeboxModel,
    width,
    height,
    mask,
    inset: Math.max(
      0,
      Math.min((Math.min(width, height) - 1) / 2, Number(profile.inset ?? 4) || 0),
    ),
  };
}
function readJukeboxes(settings) {
  const profiles = Array.isArray(settings.jukeboxes) ? settings.jukeboxes : [];
  const ids = new Set();
  const unique = profiles.filter((profile) => {
    if (!profile || typeof profile.id !== 'string' || !profile.id || ids.has(profile.id))
      return false;
    ids.add(profile.id);
    return true;
  });
  return (unique.length ? unique : [{ ...settings, id: defaultJukeboxId }]).map(normalizeJukebox);
}
// Contorno amarillo del SVG de referencia, en su viewBox original.
const rockOlaOpening =
  'M483.21 30.69c-3.5,-5.99 -9.16,-9.67 -16.23,-9.67l-404.93 0c-10.18,0 -18.44,8.26 -18.44,18.44 0,4.19 1.11,6.83 3.14,10.29l60.37 103.35c4.1,7.02 8,11.75 17.19,11.75l405.3 0c10.18,0 18.44,-8.26 18.44,-18.44 0,-4.06 -1.32,-7.96 -3.77,-11.18l-61.06 -104.54z';
function holderMaskActive(settings) {
  return settings.mask
    ? settings.mask !== 'none'
    : settings.holderMask === true && rockOlaModels.includes(settings.jukeboxModel);
}
const titleOffset = (value) =>
  Math.round(Math.max(-10, Math.min(10, Number(value) || 0)) * 10) / 10;
const titleShift = (card, field, settings) =>
  (titleOffset(card.titleOffsets?.[field === 'artist' ? 'artistCenter' : field]) * 300) /
  settings.width;
function holderOpening(settings, bottom) {
  if (settings.mask !== 'rectangle')
    return {
      path: rockOlaOpening,
      width: 591.54,
      height: 185.87,
      transform: `scale(${300 / 591.54} ${bottom / 185.87})`,
    };
  const scale = 300 / settings.width;
  const inset = settings.inset * scale;
  const right = 300 - inset;
  const lower = bottom - inset;
  const r = Math.min(2 * scale, (right - inset) / 2, (lower - inset) / 2);
  return {
    width: 300,
    height: bottom,
    transform: '',
    path: `M${inset + r} ${inset}H${right - r}Q${right} ${inset} ${right} ${inset + r}V${lower - r}Q${right} ${lower} ${right - r} ${lower}H${inset + r}Q${inset} ${lower} ${inset} ${lower - r}V${inset + r}Q${inset} ${inset} ${inset + r} ${inset}Z`,
  };
}
let holderClipId = 0;
const holderClipKeys = new Map();
function makeSvg(card, settings, holderView, holderKey) {
  const svg = makeCardArtwork(card, settings);
  const composition = holderView === 'composition';
  if (!composition && holderView !== 'print-preview') return svg;
  const bottom = (300 * settings.height) / settings.width;
  const edge = composition
    ? `<rect data-card-edge="" width="300" height="${bottom}" fill="none" stroke="#9ca39f" stroke-width="0.75" vector-effect="non-scaling-stroke" aria-hidden="true"/>`
    : '';
  if (!holderMaskActive(settings)) return svg.slice(0, -6) + edge + '</svg>';
  const opening = holderOpening(settings, bottom);
  const outline = `<path data-holder-outline="" d="${opening.path}" transform="${opening.transform}" fill="none" stroke="#dc7a24" stroke-width="1" vector-effect="non-scaling-stroke" aria-hidden="true"/>`;
  if (!composition) return svg.slice(0, -6) + outline + '</svg>';
  // Mantiene el SVG estable mientras Vue actualiza controles alrededor de la tarjeta.
  if (holderKey && !holderClipKeys.has(holderKey)) holderClipKeys.set(holderKey, ++holderClipId);
  const id = 'holder-window-' + (holderKey ? holderClipKeys.get(holderKey) : ++holderClipId);
  const start = svg.indexOf('>') + 1;
  const artwork = svg.slice(start, -6);
  const outside = `d="M0 0H${opening.width}V${opening.height}H0Z ${opening.path}" transform="${opening.transform}"`;
  const warning = artwork.replace(/<text\b[^>]*\bdata-holder-text="true"[^>]*>/g, (tag) =>
    tag.replace(/\bfill="[^"]*"/, 'fill="#a32135" visibility="visible"'),
  );
  return (
    svg.slice(0, -6) +
    `<path data-holder-shade="" ${outside} fill="white" fill-opacity="0.84" fill-rule="evenodd"/>` +
    `<defs><clipPath id="${id}"><path ${outside} clip-rule="evenodd"/></clipPath></defs>` +
    `<g class="holder-warning" visibility="hidden" clip-path="url(#${id})" aria-hidden="true">${warning}</g>` +
    edge +
    outline +
    `<g data-holder-alert="" visibility="hidden" role="img" aria-label="Texto oculto por el portatarjetas"><title>Texto oculto por el portatarjetas</title><circle cx="9" cy="${bottom - 9}" r="5.5" fill="#c52232" stroke="white" stroke-width="1.5"/></g></svg>`
  );
}
function updateHolderAlert(element) {
  const opening = element.querySelector('[data-holder-outline]');
  if (!opening) return;
  const toOpening = opening.getCTM()?.inverse();
  if (!toOpening) return;
  const obscured = [...element.querySelectorAll('text[data-holder-text]')].some((text) => {
    if (text.closest('.holder-warning')) return false;
    const matrix = text.getCTM();
    if (!matrix) return false;
    const transform = toOpening.multiply(matrix);
    // La abertura es convexa. Los rectángulos de cada carácter evitan medir los huecos del texto.
    for (let i = 0; i < text.getNumberOfChars(); i++) {
      const { x, y, width, height } = text.getExtentOfChar(i);
      if (!width || !height) continue;
      if (
        [
          [x, y],
          [x + width, y],
          [x, y + height],
          [x + width, y + height],
        ].some(
          ([left, top]) =>
            !opening.isPointInFill(new DOMPoint(left, top).matrixTransform(transform)),
        )
      )
        return true;
    }
    return false;
  });
  element
    .querySelector('[data-holder-alert]')
    .setAttribute('visibility', obscured ? 'visible' : 'hidden');
}
function makeCardArtwork(c, settings) {
  if (c.customDesign)
    return StudioTemplateTools.render(c, settings, { fit: fitLabelText, titleShift });
  const paper = cardPaint(c.paper, '#ffffff');
  const ink = c.ink === 'auto' ? StudioColorTools.automaticInk(paper) : cardPaint(c.ink, '#005bbb');
  const artistInk =
    c.artistInk === 'auto'
      ? StudioColorTools.automaticInk(paper)
      : cardPaint(c.artistInk, '#202020');
  const decorationInk = graphicInk(c);
  const H = (300 * settings.height) / settings.width;
  const sy = H / 150;
  const font = c.font || 'Georgia';
  const artistFont = c.artistFont || font;
  const name = c.displayText?.artist || artistName(c);
  const titleA = c.displayText?.a || c.a;
  const titleB = c.displayText?.b || c.b;
  const titlePx = c.titlePx ?? (20 * (+c.size || 100)) / 100;
  const artistPx = c.artistPx ?? (19 * (+c.artistSize || 100)) / 100;
  // El dibujo mantiene el tamaño y solo acorta cuando los glifos exceden el ancho.
  const tx = (text, y, px, family = font, fill = ink) => {
    const field = { 37: 'a', 75: 'artist', 112: 'b', 13: 'category', 139: 'rpm' }[y];
    const available = labelAvailable(c.style, y === 75);
    const size = +px || 20;
    const fitted = fitLabelText(text, family, size, available);
    const binding = c.designBindings
      ? `data-disc-field="${field}" data-disc-width="${available}" ${y === 75 && c.style === 'lines' ? 'data-disc-background="paper" ' : ''}`
      : '';
    const holderText = [37, 75, 112].includes(y) && fitted.text && fill !== 'transparent';
    const editableField = y === 75 ? 'artistCenter' : y === 37 || y === 112 ? field : '';
    return `<text ${binding}${holderText ? 'data-holder-text="true" ' : ''}${editableField ? `data-card-title="${editableField}" ` : ''}x="${150 + titleShift(c, field, settings)}" y="${y * sy}" text-anchor="middle" dominant-baseline="middle" font-family="${esc(family)}" font-size="${size}px" font-weight="400" fill="${fill}">${esc(fitted.text)}</text>`;
  };
  // Las fuentes se incrustan también en el SVG: la exportación y el PDF usan el mismo dibujo.
  const fontCss = [...new Set([font, artistFont])]
    .map((f) => globalThis.StudioFonts?.[f] || '')
    .join('');
  let art = '',
    artistFill = artistInk;
  const line = (y, weight = 1, dash = '0') =>
    `<path d="M10 ${y * sy}H290" stroke="${decorationInk}" stroke-width="${weight}" stroke-dasharray="${dash}" fill="none"/>`;
  const sparkle = (x, y, radius) =>
    `<path d="M0 -1Q.22 -.22 1 0Q.22 .22 0 1Q-.22 .22 -1 0Q-.22 -.22 0 -1Z" transform="translate(${x} ${y * sy}) scale(${radius})" fill="${decorationInk}"/>`;
  const centerHalf = Math.min(
    140,
    measureLabelText(
      fitLabelText(name, artistFont, +artistPx || 20, labelAvailable(c.style, true)).text,
      artistFont,
      +artistPx || 20,
    ) /
      2 +
      8,
  );
  const artistX = 150 + titleShift(c, 'artist', settings);
  if (['classic-box', 'out-ribbon', 'notes', 'star-round', 'ghosts'].includes(c.style)) {
    art = `<path d="M0 ${4 * sy}H300 M0 ${146 * sy}H300" stroke="${decorationInk}" stroke-width="${6 * sy}"/>`;
    if (c.style === 'out-ribbon')
      art += `<path d="M0 ${75 * sy}H300" stroke="${decorationInk}" stroke-width="${15 * sy}"/><path d="M28 ${57 * sy}H272L286 ${75 * sy}L272 ${93 * sy}H28L14 ${75 * sy}Z" fill="${paper}" stroke="${decorationInk}" stroke-width="3"/>`;
    else if (c.style === 'ghosts') {
      art += `<rect x="32" y="${58 * sy}" width="236" height="${34 * sy}" fill="${decorationInk}" opacity=".16"/>`;
      for (const x of [8, 278])
        art += `<path d="M${x} ${85 * sy}v-${25 * sy}a7 7 0 0 1 14 0v${25 * sy}l-4 -4 -3 4 -3 -4z" fill="${decorationInk}"/><circle cx="${x + 5}" cy="${60 * sy}" r="1.5" fill="${paper}"/><circle cx="${x + 10}" cy="${60 * sy}" r="1.5" fill="${paper}"/>`;
    } else {
      art += `<path d="M0 ${75 * sy}H300" stroke="${decorationInk}" stroke-width="${c.style === 'classic-box' ? 14 : 2}"/><rect x="30" y="${57 * sy}" width="240" height="${36 * sy}" rx="${c.style === 'star-round' ? 18 : 0}" fill="${paper}" stroke="${decorationInk}" stroke-width="2.5"/>`;
      if (c.style === 'notes')
        for (const x of [8, 280])
          art += `<path d="M8 0h1c0 3 6 4 5 9-1-2-3-3-5-4v9c0 5-9 7-9 3 0-3 5-5 8-4Z" transform="translate(${x} ${75 * sy - 9})" fill="${decorationInk}"/>`;
      if (c.style === 'star-round') for (const x of [13, 287]) art += sparkle(x, 75, 9);
    }
  } else if (c.style === 'retro-stamp') {
    art = `<rect x="4" y="${10 * sy}" width="35" height="${130 * sy}" rx="9" fill="${decorationInk}" opacity=".12"/><text transform="translate(28 ${130 * sy}) rotate(-90)" fill="${decorationInk}" font-family="Oswald" font-size="22">ROCK</text><rect x="44" y="${14 * sy}" width="252" height="${42 * sy}" fill="${paper}" opacity=".8"/><rect x="44" y="${94 * sy}" width="252" height="${42 * sy}" fill="${paper}" opacity=".8"/>`;
  } else if (c.style === 'brush') {
    art = `<path d="M4 ${76 * sy}L${Math.max(4, artistX - centerHalf)} ${72 * sy}L${Math.max(4, artistX - centerHalf)} ${75 * sy}Z M296 ${76 * sy}L${Math.min(296, artistX + centerHalf)} ${72 * sy}L${Math.min(296, artistX + centerHalf)} ${75 * sy}Z" fill="${decorationInk}"/>`;
  } else if (c.style === 'ribbon' || c.style === 'chevron') {
    art = `<path d="M6 ${58 * sy}L20 ${75 * sy}L6 ${92 * sy}H294L280 ${75 * sy}L294 ${58 * sy}Z" fill="${decorationInk}"/>`;
    if (c.style === 'chevron')
      art += `<path d="M9 ${52 * sy}H291 M9 ${98 * sy}H291" stroke="${decorationInk}" stroke-width="3"/>`;
    artistFill = paper;
  } else if (c.style === 'inverse') {
    art =
      `<rect x="10" y="${58 * sy}" width="280" height="${34 * sy}" rx="2" fill="${decorationInk}"/>` +
      line(54, 1) +
      line(96, 1);
    artistFill = paper;
  } else if (c.style === 'block') {
    art = line(55, 5) + line(95, 5) + line(49, 1) + line(101, 1);
  } else if (c.style === 'arrows') {
    art = `<path d="M10 ${50 * sy}H124L140 ${54 * sy}L124 ${58 * sy}H10Z M290 ${92 * sy}H176L160 ${96 * sy}L176 ${100 * sy}H290Z" fill="${decorationInk}"/>`;
  } else if (c.style === 'stars') {
    art = `<path d="M12 ${56 * sy}H288 M12 ${94 * sy}H288" stroke="${decorationInk}"/>`;
    for (const x of [20, 40, 260, 280]) art += sparkle(x, 75, 5);
  } else if (c.style === 'stamp') {
    art =
      line(55, 2, '5 3') +
      line(95, 2, '5 3') +
      `<path d="M10 ${63 * sy}l10 12 -10 12 M290 ${63 * sy}l-10 12 10 12" fill="none" stroke="${decorationInk}" stroke-width="3"/>`;
  } else if (c.style === 'pill') {
    art =
      line(75, 2) +
      `<rect x="${artistX - centerHalf}" y="${59 * sy}" width="${centerHalf * 2}" height="${32 * sy}" rx="${16 * sy}" fill="${paper}"/><path d="M${artistX - centerHalf + 10} ${56 * sy}H${artistX + centerHalf - 10} M${artistX - centerHalf + 10} ${94 * sy}H${artistX + centerHalf - 10}" stroke="${decorationInk}"/>`;
  } else if (c.style === 'lines') {
    art = `<path d="${c.designBindings ? `M8 ${75 * sy}H292` : `M8 ${75 * sy}H${Math.max(8, artistX - centerHalf)} M${Math.min(292, artistX + centerHalf)} ${75 * sy}H292`}" stroke="${decorationInk}" stroke-width="1.5"/>`;
  } else if (c.style === 'two') {
    art =
      line(55, 0.7) +
      line(95, 0.7) +
      `<path d="M14 ${69 * sy}l6 6 -6 6 -6 -6z M286 ${69 * sy}l6 6 -6 6 -6 -6z" fill="${decorationInk}"/>`;
  } else if (c.style === 'mono') art = line(57, 0.6, '1 4') + line(93, 0.6, '1 4');
  const meta =
    ((c.showGenre ?? c.showMeta !== false) ? tx(c.category, 13, 7, 'Arial', artistInk) : '') +
    ((c.showRpm ?? c.showMeta !== false)
      ? tx(c.rpm || settings.rpm, 139, 7, 'Arial', artistInk)
      : '') +
    ((c.showNumber ?? c.showMeta !== false)
      ? `<text ${c.designBindings ? 'data-disc-field="number" data-disc-width="80" ' : ''}x="10" y="${139 * sy}" fill="${artistInk}" font-family="Arial" font-size="7">${esc(c.number)}</text>`
      : '');

  if (c.artistInk === 'auto')
    artistFill = StudioColorTools.automaticInk(inkBackdrop(c, 'artistInk'));
  if (c.artistInk === 'transparent') artistFill = 'transparent';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${settings.width}mm" height="${settings.height}mm" viewBox="0 0 300 ${H}" overflow="hidden" role="img" aria-label="${esc(name + ' ' + c.a)}"><style>${fontCss}</style><rect width="300" height="${H}" fill="${paper}"/>${art}${tx(titleA, 37, titlePx)}${tx(name, 75, artistPx, artistFont, artistFill)}${tx(titleB, 112, titlePx)}${meta}</svg>`;
}

// Los ejemplos solo se dibujan; nunca se guardan en el disco.
const previewRecord = (card) => ({
  ...card,
  artist: card.artist || 'Artista A',
  artistB: card.artistB || (!card.artist ? 'Artista B' : ''),
  a: card.a || 'Título de la cara A',
  b: card.b || 'Título de la cara B',
});

function templatePreview(t, card, settings, sampleMeta = false) {
  return makeSvg(
    {
      ...previewRecord(card),
      style: t.id,
      ink: t.ink,
      paper: t.paper,
      artistInk: t.artistInk || '#202020',
      graphicsInk: t.graphicsInk,
      customDesign: t.design || t.customDesign || null,
      font: t.font || 'Georgia',
      artistFont: t.artistFont || '',
      fontOverride: t.fontOverride,
      artistFontOverride: t.artistFontOverride,
      ...Object.fromEntries(
        ['titlePx', 'artistPx', 'showGenre', 'showRpm', 'showNumber']
          .filter((k) => t[k] !== undefined)
          .map((k) => [k, t[k]]),
      ),
      // El catálogo muestra todos los elementos disponibles del diseño.
      ...(sampleMeta
        ? {
            showGenre: true,
            showRpm: true,
            showNumber: true,
            category: card.category || 'ROCK',
            rpm: card.rpm || '45 RPM',
            number: card.number || 'A1',
          }
        : {}),
    },
    settings,
  );
}

createApp({
  directives: {
    'holder-alert': { mounted: updateHolderAlert, updated: updateHolderAlert },
  },
  provide() {
    return {
      studioPalette: {
        getColors: () => this.activePalette,
        add: (color) => this.savePaletteColor(color),
        remove: (color) => this.removePaletteColor(color),
      },
    };
  },
  setup() {
    // --- Estado inicial y compatibilidad con copias anteriores ---
    let saved;
    try {
      saved = JSON.parse(
        localStorage.getItem('title-studio-v3') ||
          localStorage.getItem('title-studio-v2') ||
          localStorage.getItem('title-studio-v1') ||
          'null',
      );
    } catch {}
    const collections = ref(
      saved?.collections || [
        {
          id: uid(),
          name: 'Mis discos',
          cards: (saved?.cards?.length ? saved.cards : demo).map(normalize),
        },
      ],
    );
    collections.value.forEach((group) => {
      group.cards = group.cards.map(normalize);
    });
    collections.value.forEach((group) => {
      if (group.name === 'Mi colección') group.name = 'Mis discos';
      else if (/^Colección \d+$/.test(group.name))
        group.name = group.name.replace('Colección', 'Discos');
    });
    const activeCollection = ref(saved?.activeCollection || collections.value[0].id);
    const cards = computed({
      get: () =>
        collections.value.find((c) => c.id === activeCollection.value)?.cards ||
        collections.value[0].cards,
      set: (v) => {
        (
          collections.value.find((c) => c.id === activeCollection.value) || collections.value[0]
        ).cards = v;
      },
    });
    const settings = ref({
      name: 'The Jukebox Edition',
      width: saved?.width || 76,
      height: saved?.height || 38,
      jukeboxModel: '',
      holderMask: false,
      externalCatalog: false,
      discogsEndpoint: '',
      musicBrainzEnabled: true,
      discogsEnabled: false,
      rpm: '45 RPM',
      paper: 'A4',
      paperWidth: 210,
      paperHeight: 297,
      orientation: 'portrait',
      margin: 10,
      gap: 4,
      guides: true,
      crosses: true,
      bleed: false,
      ...saved?.settings,
    });
    const initialLegacySettings = { ...settings.value };
    const needsProfileMigration = !!saved && !settings.value.jukeboxes?.length;
    settings.value.jukeboxes = readJukeboxes(settings.value);
    const compositions = ref(
        saved?.compositions || [{ id: uid(), name: 'Composición 1', items: [] }],
      ),
      activeComposition = ref(saved?.activeComposition || compositions.value[0]?.id),
      pinned = ref(saved?.pinned || false);
    const composition = computed(() =>
      compositions.value.find((c) => c.id === activeComposition.value),
    );
    function profileFor(c) {
      return (
        settings.value.jukeboxes.find((profile) => profile.id === c?.jukeboxId) ||
        settings.value.jukeboxes[0]
      );
    }
    function assignLegacyProfiles(list) {
      for (const c of list) c.jukeboxId = profileFor(c).id;
    }
    assignLegacyProfiles(compositions.value);
    const effectiveSettings = computed(() => ({
      ...settings.value,
      ...profileFor(composition.value),
    }));
    const usesHolderMask = computed(() => holderMaskActive(effectiveSettings.value));
    const editingJukeboxId = ref(profileFor(composition.value).id);
    const jukeboxDraft = ref({ ...profileFor(composition.value) });
    const compositionDialog = ref(false);
    const newCompositionJukebox = ref(profileFor(composition.value).id);
    const titleTarget = ref('');
    const titleOffsetDraft = ref(0);
    const inlineTitle = ref(null);
    function selectJukebox(id) {
      editingJukeboxId.value = id;
      const profile = settings.value.jukeboxes.find((profile) => profile.id === id);
      jukeboxDraft.value = profile
        ? { ...profile }
        : {
            id: '',
            name: '',
            jukeboxModel: '',
            width: 76,
            height: 38,
            mask: 'none',
            inset: 4,
          };
    }
    function setJukeboxModel(model) {
      const draft = jukeboxDraft.value;
      draft.jukeboxModel = model;
      if (rockOlaModels.includes(model)) Object.assign(draft, rockOlaSize);
      if (model === '1455-D') draft.mask = 'trapezoid';
    }
    function saveJukebox() {
      if (!jukeboxDraft.value.name.trim()) return;
      const profile = normalizeJukebox({
        ...jukeboxDraft.value,
        id: editingJukeboxId.value || uid(),
      });
      const index = settings.value.jukeboxes.findIndex((entry) => entry.id === profile.id);
      if (index >= 0) settings.value.jukeboxes[index] = profile;
      else settings.value.jukeboxes.push(profile);
      selectJukebox(profile.id);
      notify('Jukebox guardada');
    }
    function deleteJukebox() {
      const id = editingJukeboxId.value;
      const remaining = settings.value.jukeboxes.filter((profile) => profile.id !== id);
      const replacement = remaining[0];
      if (!id || !replacement) return;
      const assigned = compositions.value.filter((c) => c.jukeboxId === id);
      const reassignment = assigned.length
        ? ` Sus ${assigned.length} composiciones pasarán a «${replacement.name}».`
        : '';
      if (!window.confirm('¿Eliminar esta jukebox?' + reassignment)) return;
      settings.value.jukeboxes = remaining;
      for (const c of assigned) c.jukeboxId = replacement.id;
      selectJukebox(replacement.id);
    }
    function openCompositionDialog() {
      newCompositionJukebox.value = profileFor(composition.value).id;
      compositionDialog.value = true;
    }
    const allCards = computed(() => collections.value.flatMap((c) => c.cards));
    const assignedSelectionsOnLoad = fillMissingSelections(allCards.value);
    // Los colores propios forman parte de los ajustes y de las copias JSON.
    // Solo estándares y colores guardados: los tonos de las tarjetas no llenan el menú.
    // Las paletas antiguas se guardaban de más reciente a más antigua.
    const customPalette = computed(() => {
      const colors = [...(settings.value.colorPalette || [])];
      if (settings.value.colorPaletteOrder !== 'oldest-first') colors.reverse();
      return [
        ...new Set(colors.filter(StudioColorTools.valid).map((color) => color.toLowerCase())),
      ];
    });
    const activePalette = computed(() => [
      ...new Set([...StudioColorTools.baseColors, ...customPalette.value]),
    ]);
    function savePaletteColor(color) {
      if (!StudioColorTools.valid(color)) return;
      settings.value.colorPalette = [...new Set([...customPalette.value, color.toLowerCase()])];
      settings.value.colorPaletteOrder = 'oldest-first';
    }
    function removePaletteColor(color) {
      settings.value.colorPalette = customPalette.value.filter(
        (value) => value !== color.toLowerCase(),
      );
      settings.value.colorPaletteOrder = 'oldest-first';
    }
    // El disco aporta el contenido; cada posición conserva su propio estilo.
    const appearanceKeys = [
      'style',
      'ink',
      'artistInk',
      'graphicsInk',
      'paper',
      'font',
      'artistFont',
      'fontOverride',
      'artistFontOverride',
      'size',
      'artistSize',
      'showMeta',
      'showGenre',
      'showRpm',
      'showNumber',
      'titlePx',
      'artistPx',
      'customDesign',
    ];
    const appearanceOf = (c) => Object.fromEntries(appearanceKeys.map((k) => [k, c[k]]));
    // Añade identidad y apariencia a las tarjetas creadas con esquemas antiguos.
    function migrateCompositions() {
      compositions.value.forEach((c) =>
        c.items.forEach((i) => {
          i.id ||= uid();
          i.appearance ||= appearanceOf(
            allCards.value.find((c) => c.id === i.cardId) || normalize({}),
          );
          i.appearance.titlePx ??= (20 * (+i.appearance.size || 100)) / 100;
          i.appearance.artistPx ??= (19 * (+i.appearance.artistSize || 100)) / 100;
          for (const key of ['showGenre', 'showRpm', 'showNumber'])
            i.appearance[key] ??= i.appearance.showMeta !== false;
        }),
      );
    }
    migrateCompositions();
    const selectedItemId = ref(null),
      currentItem = computed(() =>
        composition.value?.items.find((i) => i.id === selectedItemId.value),
      );
    const renderedCard = (i) => {
      const c = allCards.value.find((c) => c.id === i.cardId);
      return c
        ? {
            ...c,
            ...i.appearance,
            ...labelContent(c, i.text),
            displayText: {},
            artistCenter: i.text?.artistCenter,
            titleOffsets: i.titleOffsets,
          }
        : null;
    };
    const compositionCards = computed(
      () => composition.value?.items.map(renderedCard).filter(Boolean) || [],
    );
    // --- Selección, navegación y estado temporal de la interfaz ---
    const desktopMouse = window.matchMedia?.(
      '(min-width: 901px) and (any-hover: hover) and (any-pointer: fine)',
    );
    const minZoom = 0.65;
    const maxZoom = 6;
    const zoomOptions = [0.65, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6];
    const selected = ref(saved?.ui?.selected || cards.value[0]?.id),
      view = ref(
        ['compose', 'collection', 'templates', 'print', 'transfer', 'settings'].includes(
          saved?.ui?.view,
        )
          ? saved.ui.view
          : 'compose',
      ),
      drawer = ref(false),
      mode = ref(saved?.ui?.mode === 'single' ? 'single' : 'grid'),
      zoom = ref(Math.max(minZoom, Math.min(maxZoom, Number(saved?.ui?.zoom) || 1))),
      query = ref(''),
      templateFilter = ref('Todos'),
      saveStatus = ref('Todo guardado'),
      snackbar = ref(false),
      message = ref(''),
      history = ref([]),
      importRows = ref([]),
      importHeaders = ref([]),
      mapping = ref({}),
      importFile = ref(''),
      pasted = ref('');
    const page = ref(1),
      pageSize = ref([25, 50, 100].includes(saved?.ui?.pageSize) ? saved.ui.pageSize : 25),
      filters = ref({}),
      columnKeys = ref(
        Array.isArray(saved?.ui?.columnKeys)
          ? saved.ui.columnKeys.filter((key) => columns.some((c) => c.key === key))
          : ['artist', 'artistB', 'a', 'b'],
      ),
      sortKey = ref('number'),
      sortDirection = ref(1),
      picked = ref([]),
      picker = ref(false),
      pickerQuery = ref(''),
      pickerPage = ref(1),
      printSource = ref(saved?.printSource || 'collection'),
      printPage = ref(1),
      composePage = ref(Math.max(0, Number(saved?.ui?.composePage) || 0)),
      deleteSheetDialog = ref(false),
      groupDialog = ref(false),
      groupName = ref(''),
      groupEditing = ref(false),
      backupScope = ref('system'),
      pendingBackup = ref(null);
    // --- Persistencia y deshacer ---
    // La instantánea incluye datos y preferencias, pero no los modales abiertos.
    const snapshot = () => ({
      schema: 5,
      ui: {
        selected: selected.value,
        view: view.value,
        mode: mode.value,
        zoom: zoom.value,
        pageSize: pageSize.value,
        composePage: composePage.value,
        columnKeys: columnKeys.value,
      },
      printSource: printSource.value,
      collections: collections.value,
      activeCollection: activeCollection.value,
      compositions: compositions.value,
      activeComposition: activeComposition.value,
      settings: settings.value,
      pinned: pinned.value,
    });
    let last = JSON.stringify(snapshot()),
      skip = false,
      dragging = false,
      hydrating = false;
    const notify = (m) => {
      message.value = m;
      snackbar.value = true;
    };
    function reportRepeatedSelections() {
      const groups = new Map();
      for (const record of allCards.value) {
        const key = selectionKey(record.number);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(record);
      }
      const repeated = [...groups.values()].filter((group) => group.length > 1);
      if (!repeated.length) return false;
      const examples = repeated
        .slice(0, 3)
        .map(
          (group) =>
            group[0].number +
            ' (' +
            group.map((record) => record.artist || record.a).join(', ') +
            ')',
        );
      const remaining = repeated.length - examples.length;
      notify(
        'Selecciones repetidas: ' + examples.join(' · ') + (remaining ? ' · +' + remaining : ''),
      );
      return true;
    }
    function resolveSelection(value, original) {
      const number =
        selectionText(value) || original?.number || selectionAllocator(allCards.value)();
      const key = selectionKey(number);
      if (original && key === selectionKey(original.number)) return number;
      const conflict = allCards.value.find((record) => selectionKey(record.number) === key);
      if (!conflict) return number;
      notify(selectionConflict(number, conflict));
      return null;
    }
    function editSelection(record, event) {
      const number = resolveSelection(event.target.value, record);
      if (number !== null) record.number = number;
      event.target.value = record.number;
    }
    // Durante el arrastre se guarda el estado, sin crear un paso de deshacer por píxel.
    watch(
      [
        collections,
        compositions,
        activeCollection,
        activeComposition,
        settings,
        pinned,
        printSource,
        selected,
        view,
        mode,
        zoom,
        pageSize,
        composePage,
        columnKeys,
      ],
      () => {
        const next = JSON.stringify(snapshot());
        if (!skip && !dragging && next !== last) {
          history.value.push(last);
          if (history.value.length > 30) history.value.shift();
        }
        skip = false;
        last = next;
        try {
          localStorage.setItem('title-studio-v3', next);
          saveStatus.value = 'Todo guardado';
        } catch {
          saveStatus.value = 'Sin guardado local';
          notify('No se pudo guardar. Descarga una copia JSON.');
        }
      },
      { deep: true, immediate: assignedSelectionsOnLoad || needsProfileMigration },
    );
    reportRepeatedSelections();
    watch(activeCollection, () => {
      if (view.value === 'collection') {
        selected.value = cards.value[0]?.id;
        selectedItemId.value = null;
      }
      page.value = 1;
      picked.value = [];
      query.value = '';
      filters.value = {};
      pickerPage.value = 1;
    });
    // Evita redistribuir tarjetas mientras se recupera su geometría guardada.
    function restore(s) {
      if (!Array.isArray(s.collections) || !s.collections.length) throw Error('Copia no válida');
      hydrating = true;
      collections.value = s.collections.map((group) => ({
        ...group,
        cards: group.cards.map(normalize),
      }));
      fillMissingSelections(allCards.value);
      compositions.value = s.compositions || [];
      migrateCompositions();
      selectedItemId.value = null;
      activeCollection.value = s.activeCollection || s.collections[0].id;
      activeComposition.value = s.activeComposition || compositions.value[0]?.id;
      settings.value = { ...settings.value, ...s.settings };
      settings.value.jukeboxes = readJukeboxes(s.settings || settings.value);
      assignLegacyProfiles(compositions.value);
      migrateLegacyGrid(s.settings, compositions.value);
      selectJukebox(profileFor(composition.value).id);
      printSource.value = ['collection', 'composition', 'selected'].includes(s.printSource)
        ? s.printSource
        : 'collection';
      pinned.value = !!s.pinned;
      selected.value = s.ui?.selected || cards.value[0]?.id;
      if (s.ui) {
        columnKeys.value = Array.isArray(s.ui.columnKeys)
          ? s.ui.columnKeys.filter((key) => columns.some((c) => c.key === key))
          : ['artist', 'artistB', 'a', 'b'];
        if (
          ['compose', 'collection', 'templates', 'print', 'transfer', 'settings'].includes(
            s.ui.view,
          )
        )
          view.value = s.ui.view;
        mode.value = s.ui.mode === 'single' ? 'single' : 'grid';
        composePage.value = Math.max(0, Number(s.ui.composePage) || 0);
        zoom.value = Math.max(minZoom, Math.min(maxZoom, Number(s.ui.zoom) || 1));
        if ([25, 50, 100].includes(s.ui.pageSize)) pageSize.value = s.ui.pageSize;
      }
      Vue.nextTick(() => (hydrating = false));
    }
    // --- Listas de discos de vinilos y composiciones de salida ---
    function newCollection() {
      groupEditing.value = false;
      groupName.value = '';
      groupDialog.value = true;
    }
    function renameCollection() {
      groupEditing.value = true;
      groupName.value = collectionName.value;
      groupDialog.value = true;
    }
    function saveGroup() {
      const name = groupName.value.trim().slice(0, 100);
      if (!name) return;
      if (groupEditing.value) collectionName.value = name;
      else {
        const group = { id: uid(), name, cards: [] };
        collections.value.push(group);
        activeCollection.value = group.id;
      }
      groupDialog.value = false;
    }
    function deleteCollection() {
      if (collections.value.length === 1) return;
      const ids = new Set(cards.value.map((c) => c.id));
      compositions.value.forEach((c) => (c.items = c.items.filter((i) => !ids.has(i.cardId))));
      collections.value = collections.value.filter((c) => c.id !== activeCollection.value);
      activeCollection.value = collections.value[0].id;
    }
    function newComposition(jukeboxId = profileFor(composition.value).id) {
      const c = {
        id: uid(),
        name: 'Composición ' + (compositions.value.length + 1),
        items: [],
        jukeboxId,
      };
      compositions.value.push(c);
      activeComposition.value = c.id;
      compositionDialog.value = false;
    }
    function deleteComposition() {
      compositions.value = compositions.value.filter((c) => c.id !== activeComposition.value);
      activeComposition.value = compositions.value[0]?.id;
    }
    function copyComposition() {
      if (!composition.value) return;
      const c = JSON.parse(JSON.stringify(composition.value));
      c.id = uid();
      c.name += ' (copia)';
      compositions.value.push(c);
      activeComposition.value = c.id;
    }
    // --- Correspondencia entre huecos y coordenadas físicas ---
    // Las posiciones se almacenan en milímetros; el zoom solo cambia su presentación.
    function positionInGrid(index, { cols, rows, margin, gap, width, height }) {
      const count = cols * rows;
      const k = index % count;
      return {
        page: Math.floor(index / count),
        x: margin + (k % cols) * (width + gap),
        y: margin + Math.floor(k / cols) * (height + gap),
      };
    }
    const slotPosition = (index) =>
      positionInGrid(index, gridLayout(profileFor(composition.value)));
    function slotIndex(item) {
      return (
        (item.page || 0) * capacity.value +
        Math.round(
          (item.y - settings.value.margin) / (effectiveSettings.value.height + settings.value.gap),
        ) *
          Math.max(1, printCols.value) +
        Math.round(
          (item.x - settings.value.margin) / (effectiveSettings.value.width + settings.value.gap),
        )
      );
    }
    // La inserción múltiple ocupa los primeros huecos libres sin cerrar otros huecos.
    function addToComposition(ids = picked.value) {
      if (!composition.value) newComposition();
      const present = new Set(composition.value.items.map((i) => i.cardId)),
        occupied = new Set(composition.value.items.map(slotIndex));
      ids.forEach((id) => {
        if (!present.has(id) && allCards.value.some((c) => c.id === id)) {
          let index = composePage.value * capacity.value;
          while (occupied.has(index)) index++;
          composition.value.items.push({
            id: uid(),
            cardId: id,
            appearance: appearanceOf(allCards.value.find((c) => c.id === id)),
            ...slotPosition(index),
          });
          present.add(id);
          occupied.add(index);
        }
      });
      notify('Discos añadidos a la composición');
      picker.value = false;
      picked.value = [];
    }
    function openPicker() {
      picked.value = [];
      sourceQuery.value = '';
      sourceCollection.value = '';
      pickerPage.value = 1;
      picker.value = true;
    }
    function pickAllResults() {
      picked.value = [...new Set([...picked.value, ...batchRecords.value.map((c) => c.id)])];
    }
    function removeFromComposition(id) {
      if (composition.value)
        composition.value.items = composition.value.items.filter(
          (i) =>
            i.id !== id && (composition.value.items.some((x) => x.id === id) || i.cardId !== id),
        );
      actionCardId.value = null;
    }
    // --- Acciones contextuales y formularios de tarjeta ---
    const styleDialog = ref(false),
      extraPages = ref(0);
    const insertMode = ref('new'),
      sourceCollection = ref(''),
      sourceQuery = ref(''),
      sourceRecordId = ref(''),
      destinationCollection = ref(activeCollection.value),
      movingItemId = ref(null),
      styleOnDraft = ref(false),
      styleAll = ref(false),
      batchStyle = ref(normalize({})),
      dragActive = ref(false),
      draggedCardId = ref(null),
      dragEdge = ref(0);
    const actionCardId = ref(null),
      editorDialog = ref(false),
      deleteDialog = ref(false),
      resetCardsDialog = ref(false),
      editorMode = ref('edit'),
      editorContext = ref('composition'),
      draft = ref(normalize({})),
      pendingSlot = ref(null),
      editorSource = ref(null);
    // La búsqueda externa prepara el mismo borrador que el alta manual.
    const catalogTitle = ref('');
    const catalogSources = computed(() => ({
      musicbrainz: settings.value.externalCatalog && settings.value.musicBrainzEnabled,
      discogs: settings.value.externalCatalog && settings.value.discogsEnabled,
    }));
    const catalogResultCover = (release) => StudioCatalog.resultCover(release);
    const catalogSevenOnly = ref(true);
    const catalogResults = ref([]);
    const catalogEdition = ref(null);
    const catalogTrackA = ref('');
    const catalogTrackB = ref('');
    const catalogBusy = ref(false);
    const catalogMessage = ref('');
    const catalogSuggestions = ref([]);
    const catalogCorrection = ref('');
    const catalogFailures = ref([]);
    let suggestionTimer;
    let suggestionRequest = 0;
    function clearSuggestions() {
      if (suggestionTimer !== undefined) clearTimeout(suggestionTimer);
      suggestionTimer = undefined;
      suggestionRequest++;
      catalogSuggestions.value = [];
    }
    let catalogRequest = 0;
    function resetCatalog() {
      catalogRequest++;
      catalogTitle.value = '';
      catalogSevenOnly.value = true;
      catalogResults.value = [];
      catalogEdition.value = null;
      catalogTrackA.value = catalogTrackB.value = '';
      catalogMessage.value = '';
      catalogCorrection.value = '';
      catalogFailures.value = [];
      clearSuggestions();
      catalogBusy.value = false;
    }
    watch([editorDialog, insertMode], resetCatalog);
    const catalogText = (value) => value.trim().replace(/\s+/g, ' ').toLowerCase();
    watch(catalogTitle, (input) => {
      clearSuggestions();
      catalogCorrection.value = '';
      if (
        !editorDialog.value ||
        !settings.value.externalCatalog ||
        !catalogSources.value.musicbrainz ||
        input.trim().length < 3
      )
        return;
      const request = suggestionRequest;
      const active = () =>
        request === suggestionRequest && catalogSources.value.musicbrainz && editorDialog.value;
      suggestionTimer = setTimeout(async () => {
        const update = (suggestions) => {
          if (active() && !catalogBusy.value)
            catalogSuggestions.value = suggestions.filter(
              (item) => catalogText(item.value) !== catalogText(input),
            );
        };
        update(await StudioCatalog.suggest(input, active, update).catch(() => []));
      }, 450);
    });
    async function searchCatalog(literal = false, chosen = '') {
      if (!settings.value.externalCatalog || catalogBusy.value || !catalogTitle.value.trim())
        return;
      const request = ++catalogRequest;
      const input = catalogTitle.value.trim();
      clearSuggestions();
      catalogCorrection.value = '';
      catalogBusy.value = true;
      catalogMessage.value = '';
      catalogFailures.value = [];
      catalogResults.value = [];
      catalogEdition.value = null;
      try {
        const active = () =>
          request === catalogRequest &&
          settings.value.externalCatalog &&
          catalogTitle.value.trim() === input;
        const format = catalogSevenOnly.value;
        const tasks = [];
        if (catalogSources.value.musicbrainz)
          tasks.push([
            'MusicBrainz',
            searchMusicBrainz(chosen || input, literal || Boolean(chosen), format, active),
          ]);
        if (catalogSources.value.discogs)
          tasks.push([
            'Discogs',
            StudioCatalog.searchDiscogs(settings.value.discogsEndpoint, chosen || input, format),
          ]);
        const responses = await Promise.allSettled(tasks.map(([, result]) => result));
        if (!active()) return;
        catalogResults.value = responses.flatMap((response) =>
          response.status === 'fulfilled' ? response.value : [],
        );
        catalogFailures.value = tasks
          .filter((_, index) => responses[index].status === 'rejected')
          .map(([name]) => name);
        if (!catalogResults.value.length) {
          catalogMessage.value = !tasks.length
            ? 'Activa una fuente en Ajustes.'
            : 'Sin resultados. Prueba con menos palabras o amplía el formato.';
        }
      } finally {
        if (request === catalogRequest) catalogBusy.value = false;
      }
    }
    async function searchMusicBrainz(input, literal, format, active) {
      const run = (value) => StudioCatalog.contextualSearch(value, format, active, true);
      let { results, description } = await run(input);
      if (!literal && !results.length && active()) {
        const candidates = await StudioCatalog.suggest(input, active).catch(() => []);
        const options = candidates.filter((item) => catalogText(item.value) !== catalogText(input));
        const bestDistance = options[0]?.distance;
        const corrections = new Map(
          options
            .filter((item) => item.distance === bestDistance)
            .map((item) => {
              const value = item.distance === 0 ? item.value : item.correction || item.value;
              return [catalogText(value), value];
            }),
        );
        if (bestDistance <= 1 && corrections.size === 1) {
          const value = corrections.values().next().value;
          const corrected = await run(value);
          if (corrected.results.length && active()) {
            ({ results, description } = corrected);
            catalogCorrection.value = value;
          }
        }
        if (active() && !results.length) catalogSuggestions.value = options;
        if (!options.length && !results.length && active())
          ({ results, description } = await StudioCatalog.contextualSearch(input, format, active));
      }
      if (active() && results.length) catalogMessage.value = 'Búsqueda: ' + description;
      return results;
    }
    async function selectCatalogEdition(id) {
      if (catalogBusy.value) return;
      const request = ++catalogRequest;
      catalogBusy.value = true;
      catalogMessage.value = '';
      try {
        const edition = id.startsWith('discogs:')
          ? await StudioCatalog.discogsEdition(
              settings.value.discogsEndpoint,
              id,
              catalogResults.value.find((row) => row.id === id)?.image,
            )
          : await StudioCatalog.edition(
              id,
              () => request === catalogRequest && settings.value.externalCatalog,
            );
        if (!edition || request !== catalogRequest) return;
        catalogEdition.value = edition;
        const { tracks } = edition;
        const a = tracks.find((track) => track.medium === 1 && /^A(?:1)?$/i.test(track.position));
        const b = tracks.find((track) => track.medium === 1 && /^B(?:1)?$/i.test(track.position));
        catalogTrackA.value = (a || tracks[0])?.key || '';
        catalogTrackB.value =
          (
            b ||
            (tracks.length === 2 ? tracks.find((track) => track.key !== catalogTrackA.value) : null)
          )?.key || '';
      } catch {
        if (request === catalogRequest)
          catalogMessage.value = 'No se pudo cargar la edición. Vuelve a seleccionarla.';
      } finally {
        if (request === catalogRequest) catalogBusy.value = false;
      }
    }
    async function applyCatalogEdition() {
      const edition = catalogEdition.value;
      if (!edition || catalogBusy.value || !(catalogTrackA.value || catalogTrackB.value)) return;
      const request = ++catalogRequest;
      const a = edition.tracks.find((track) => track.key === catalogTrackA.value);
      const b = edition.tracks.find((track) => track.key === catalogTrackB.value);
      catalogBusy.value = true;
      catalogMessage.value = 'Buscando audio abierto para las caras elegidas…';
      let audio = {};
      let unavailable = false;
      try {
        audio = await StudioCatalog.audioForTracks(
          [a, b],
          () => request === catalogRequest && settings.value.externalCatalog,
        );
      } catch {
        unavailable = true;
      }
      if (request !== catalogRequest) return;
      const take = (track) =>
        track && {
          id: track.id,
          title: track.title,
          artist: track.artist,
          audio: audio[track.id],
        };
      const artist = a?.artist || b?.artist || edition.artist;
      Object.assign(draft.value, {
        a: a?.title || '',
        b: b?.title || '',
        artist,
        artistB: b?.artist && b.artist !== artist ? b.artist : '',
        label: edition.label,
        year: edition.year,
        catalog: StudioCatalog.normalize({
          releaseId: edition.id,
          image: edition.image,
          audioChecked: !unavailable,
          front: edition.front,
          a: take(a),
          b: take(b),
        }),
      });
      catalogBusy.value = false;
      catalogMessage.value = unavailable
        ? 'Datos importados. No se pudo consultar el audio abierto.'
        : 'Datos importados. Revísalos antes de guardar.';
    }
    const catalogChecks = ref({});
    const catalogKey = (card) =>
      JSON.stringify([card.id, card.a, card.b, card.artist, card.artistB, card.year, card.label]);
    const pendingDiscs = computed(() =>
      catalogSources.value.musicbrainz && view.value === 'collection'
        ? cards.value.filter(
            (card) =>
              !card.catalog?.audioChecked && (card.a || card.b) && (card.artist || card.artistB),
          )
        : [],
    );
    let checkingDiscs = false;
    async function linkDisc(card, releaseId, automatic = false) {
      const key = catalogKey(card);
      const state = catalogChecks.value[key];
      if (!state || state.linking) return;
      state.linking = true;
      try {
        const active = () => settings.value.externalCatalog && catalogChecks.value[key] === state;
        const release = await StudioCatalog.edition(releaseId, active);
        if (!release || !active()) return;
        const sides = StudioCatalog.matchSides(card, release);
        if (
          !sides ||
          (automatic &&
            ((card.year && String(card.year) !== release.year) ||
              (card.label && card.label.trim().toLowerCase() !== release.label.toLowerCase())))
        ) {
          state.message = 'Revisa la edición y las pistas en Editar disco.';
          return;
        }
        let audio = {};
        try {
          audio = await StudioCatalog.audioForTracks(Object.values(sides), active);
        } catch {
          // La ficha se puede vincular aunque un proveedor de audio esté desconectado.
        }
        if (
          !settings.value.externalCatalog ||
          !cards.value.includes(card) ||
          catalogKey(card) !== key ||
          card.catalog
        )
          return;
        const catalog = { releaseId, front: release.front, audioChecked: true };
        for (const [side, track] of Object.entries(sides)) {
          catalog[side] = {
            id: track.id,
            title: card[side],
            artist: side === 'b' ? card.artistB || card.artist : card.artist,
            audio: audio[track.id],
          };
        }
        card.catalog = StudioCatalog.normalize(catalog);
      } catch {
        state.message = 'No se pudo cargar la ficha.';
      } finally {
        state.linking = false;
      }
    }
    async function checkDiscs() {
      if (checkingDiscs) return;
      checkingDiscs = true;
      try {
        let card;
        while (
          (card = pendingDiscs.value.find((entry) => !catalogChecks.value[catalogKey(entry)]))
        ) {
          const key = catalogKey(card);
          catalogChecks.value[key] = { message: 'Buscando ficha…', choices: [] };
          const state = catalogChecks.value[key];
          const active = () => settings.value.externalCatalog && catalogChecks.value[key] === state;
          try {
            if (card.catalog) {
              // Las copias de 7.43 ya guardan la edición y la grabación elegidas.
              const previous = card.catalog;
              const release = await StudioCatalog.edition(previous.releaseId, active);
              if (!release || !active()) continue;
              const missing = ['a', 'b'].filter((side) => previous[side] && !previous[side].audio);
              const tracks = missing.map((side) =>
                release.tracks.find((track) => track.id === previous[side].id),
              );
              const found = await StudioCatalog.audioForTracks(tracks, active);
              if (
                !settings.value.externalCatalog ||
                !cards.value.includes(card) ||
                card.catalog !== previous ||
                key !== catalogKey(card)
              )
                continue;
              for (const side of missing) previous[side].audio = found[previous[side].id];
              previous.audioChecked = true;
              continue;
            }
            const choices = await StudioCatalog.search(
              card.a || card.b,
              card.a ? card.artist : card.artistB || card.artist,
              'recording',
              true,
              active,
            );
            if (
              !settings.value.externalCatalog ||
              !cards.value.includes(card) ||
              key !== catalogKey(card)
            )
              continue;
            state.choices = choices;
            state.message = choices.length ? 'Selecciona la edición' : 'Sin coincidencias en 7″';
            if (choices.length === 1 && card.a && card.b) await linkDisc(card, choices[0].id, true);
          } catch {
            state.message = 'Catálogo sin conexión';
          }
        }
      } finally {
        checkingDiscs = false;
      }
    }
    function retryDisc(card) {
      delete catalogChecks.value[catalogKey(card)];
      checkDiscs();
    }
    watch(() => pendingDiscs.value.map(catalogKey), checkDiscs, { immediate: true });
    const playingCatalog = ref(null);
    const catalogAudio = ref(null);
    watch(
      () => settings.value.externalCatalog,
      (enabled) => {
        if (enabled) return;
        resetCatalog();
        playingCatalog.value = null;
        catalogChecks.value = {};
      },
    );
    watch(playingCatalog, () => catalogAudio.value?.pause(), { flush: 'sync' });
    function playCatalog(record, side) {
      const audio = StudioCatalog.mediaFor(record, side);
      if (!audio) return;
      if (playingCatalog.value?.id === record.id && playingCatalog.value?.side === side) {
        playingCatalog.value = null;
        return;
      }
      playingCatalog.value = { ...audio, id: record.id, side, title: record[side] };
      Vue.nextTick(() => {
        const player = catalogAudio.value;
        if (!player) return;
        player.closest('.catalog-player')?.scrollIntoView({ block: 'nearest' });
        player.play()?.catch(() => {});
      });
    }
    function catalogPlaybackError() {
      notify('No se pudo reproducir el audio. Puedes abrir la fuente desde el reproductor.');
    }
    watch([view, activeCollection], () => (playingCatalog.value = null));
    watch(pagedCatalogRecord, (audio) => {
      if (playingCatalog.value && audio?.url !== playingCatalog.value.url)
        playingCatalog.value = null;
    });
    function pagedCatalogRecord() {
      const playing = playingCatalog.value;
      const record = playing && cards.value.find((card) => card.id === playing.id);
      return record ? StudioCatalog.mediaFor(record, playing.side) : null;
    }
    // El formulario habitual edita la posición sin alterar los textos del vinilo.
    const editorOriginal = computed(() => {
      if (editorContext.value !== 'composition' || editorMode.value !== 'edit') return null;
      const item = composition.value?.items.find((entry) => entry.id === editorSource.value);
      const record = item && allCards.value.find((record) => record.id === item.cardId);
      if (record && titleTarget.value === 'artistCenter')
        return {
          ...record,
          artistCenter: artistName(labelContent(record, item.text)),
        };
      return record || null;
    });
    const fontRevision = ref(0);
    function refreshFontMetrics() {
      textMetricsCache.clear();
      fontRevision.value++;
    }
    if (document.fonts?.ready) {
      Promise.all(
        Object.keys(globalThis.StudioFonts || {}).map((family) =>
          document.fonts.load('400 20px "' + family + '"'),
        ),
      ).then(refreshFontMetrics, refreshFontMetrics);
      document.fonts.addEventListener?.('loadingdone', refreshFontMetrics);
    }
    const editorOverflow = computed(() => {
      fontRevision.value;
      return Object.fromEntries(
        ['artist', 'artistB', 'a', 'b'].map((key) => [
          key,
          Boolean(draft.value[key]) && labelField(draft.value, key).truncated,
        ]),
      );
    });
    watch(activeComposition, () => {
      finishInlineTitle(false);
      selectedItemId.value = null;
      actionCardId.value = null;
      extraPages.value = 0;
      editorDialog.value = false;
      deleteDialog.value = false;
      resetCardsDialog.value = false;
    });
    function selectCard(id, showActions = true) {
      if (suppressCardClick) return;
      const item =
        composition.value?.items.find((i) => i.id === id) ||
        composition.value?.items.find((i) => i.cardId === id);
      selectedItemId.value = item?.id || null;
      selected.value = item?.cardId || id;
      const key = item?.id || id;
      actionCardId.value = showActions && actionCardId.value !== key ? key : null;
    }
    // Alternativa táctil al arrastre: elegir la tarjeta y después su destino.
    function beginMove() {
      if (suppressCardClick) return;
      movingItemId.value = currentItem.value?.id;
      actionCardId.value = null;
      notify('Toca el hueco de destino. Si está ocupado, las tarjetas se desplazarán.');
    }
    function moveToSlot(index) {
      moveItem(movingItemId.value, index);
      movingItemId.value = null;
    }
    let titleClickTimer;
    function slotClick(slot, event) {
      if (titleClickTimer !== undefined) clearTimeout(titleClickTimer);
      if (movingItemId.value) {
        moveToSlot(slot.index);
        return;
      }
      if (slot.item && event?.target.closest('text[data-card-title]')) {
        if (editorDialog.value && titleTarget.value) return;
        const id = slot.item.id;
        const actionsVisible = actionCardId.value === id;
        selectCard(id, false);
        // El menú de acciones puede cubrir el título antes del segundo clic.
        if (!actionsVisible)
          titleClickTimer = setTimeout(() => {
            if (selectedItemId.value === id && !editorDialog.value && !inlineTitle.value)
              actionCardId.value = id;
          }, 500);
      } else if (slot.item) selectCard(slot.item.id);
      else createAtSlot(slot.index);
    }
    // La búsqueda reúne discos de cualquier lista de discos sin cambiar la lista de discos activa.
    const sourceRecords = computed(() =>
      collections.value
        .filter((c) => !sourceCollection.value || c.id === sourceCollection.value)
        .flatMap((group) => group.cards.map((card) => ({ ...card, collectionName: group.name })))
        .filter((c) =>
          plain(artistName(c) + ' ' + c.a + ' ' + c.b + ' ' + c.number).includes(
            plain(sourceQuery.value),
          ),
        ),
    );
    const batchRecords = computed(() =>
      sourceRecords.value.filter(
        (card) => !composition.value?.items.some((item) => item.cardId === card.id),
      ),
    );
    function chooseSource(id) {
      sourceRecordId.value = id;
      const c = allCards.value.find((c) => c.id === id);
      if (c) draft.value = normalize({ ...c });
    }
    // En un formulario se cambia el borrador; cancelar no modifica la composición.
    const defaultStyleId = ref(''),
      stylePanel = ref('edit');
    const styleCard = computed(() =>
      defaultStyleId.value
        ? batchStyle.value
        : styleAll.value
          ? batchStyle.value
          : styleOnDraft.value
            ? draft.value
            : current.value,
    );
    const styleFonts = computed(() => StudioTemplateTools.styleFonts(styleCard.value));
    const styleTextFactors = computed(() => {
      const card = styleCard.value;
      if (!card.customDesign) return { titlePx: 1, artistPx: 1 };
      const { song, artist } = StudioTemplateTools.styleTextLayers(card);
      return { titlePx: (song?.fontSize ?? 20) / 20, artistPx: (artist?.fontSize ?? 19) / 19 };
    });
    const styleTextSizes = computed(() => {
      const card = styleCard.value;
      const factors = styleTextFactors.value;
      return {
        titlePx: +((card.titlePx ?? 20) * factors.titlePx).toFixed(2),
        artistPx: +((card.artistPx ?? 19) * factors.artistPx).toFixed(2),
      };
    });
    const styleTextDefaults = computed(() => {
      const id = styleCard.value.style;
      const template = catalogTemplates.value.find((entry) => entry.id === id);
      return {
        titlePx: template?.titlePx ?? 20,
        artistPx: template?.artistPx ?? 19,
      };
    });
    const styleTextCustomized = (key) =>
      Math.abs(
        (styleCard.value[key] ?? styleTextDefaults.value[key]) - styleTextDefaults.value[key],
      ) > 0.0001;
    const sideBSizes = computed(() => {
      const card = styleCard.value;
      const sideB = card.customDesign?.elements.find(
        (layer) => layer.type === 'text' && layer.visible !== false && layer.field === 'b',
      );
      if (!sideB) return null;
      const size = +(sideB.fontSize * StudioTemplateTools.textScale(sideB, card)).toFixed(2);
      return size === styleTextSizes.value.titlePx ? null : size;
    });
    function resetStyleTextSize(key) {
      styleCard.value[key] = styleTextDefaults.value[key];
    }
    function setStyleTextSize(key, value) {
      const size = Number(value);
      if (!Number.isFinite(size) || size <= 0) return;
      const base = size / styleTextFactors.value[key];
      styleCard.value[key] = Math.min(48, Math.max(6, base));
    }
    const songSizeInput = computed({
      get: () => styleTextSizes.value.titlePx,
      set: (value) => setStyleTextSize('titlePx', value),
    });
    const artistSizeInput = computed({
      get: () => styleTextSizes.value.artistPx,
      set: (value) => setStyleTextSize('artistPx', value),
    });
    function openStyle(onDraft = false, panel = 'edit') {
      defaultStyleId.value = '';
      stylePanel.value = panel;
      styleAll.value = false;
      styleOnDraft.value = onDraft;
      styleDialog.value = true;
      actionCardId.value = null;
    }
    // Cambia solo la apariencia de las posiciones; conserva discos, huecos y textos.
    function shuffleStyles() {
      const choices = catalogTemplates.value.filter((t) => !t.hidden);
      if (!choices.length) return;
      for (const item of composition.value?.items || []) {
        const template = choices[Math.floor(Math.random() * choices.length)];
        item.appearance = {
          ...item.appearance,
          style: template.id,
          ink: template.ink,
          paper: template.paper,
          artistInk: template.artistInk || '#202020',
          font: template.font || 'Georgia',
          artistFont: template.artistFont || '',
          fontOverride: false,
          artistFontOverride: false,
          graphicsInk: template.graphicsInk,
          ...(settings.value.templateDefaults?.[template.id] || {}),
          customDesign: template.design ? StudioTemplateTools.clone(template.design) : null,
        };
      }
      notify('Estilos mezclados');
    }
    function openStyleAll() {
      defaultStyleId.value = '';
      stylePanel.value = 'edit';
      if (!compositionCards.value.length) return;
      styleAll.value = true;
      batchStyle.value = normalize({ ...current.value });
      styleDialog.value = true;
      actionCardId.value = null;
    }
    function dismissCardActions(event) {
      if (!event.target.closest?.('.positioned-label')) actionCardId.value = null;
    }
    function useTemplate(t) {
      const target = styleDialog.value ? styleCard.value : current.value;
      Object.assign(target, {
        style: t.id,
        ink: t.ink,
        paper: t.paper,
        font: t.font || 'Georgia',
        artistFont: t.artistFont || '',
        fontOverride: false,
        artistFontOverride: false,
        artistInk: t.artistInk || '#202020',
        graphicsInk: t.graphicsInk,
        titlePx: t.titlePx ?? 20,
        artistPx: t.artistPx ?? 19,
        // Los predeterminados personalizados se copian a esta posición.
        ...(settings.value.templateDefaults?.[t.id] || {}),
        customDesign: t.design ? StudioTemplateTools.clone(t.design) : null,
      });
    }

    // Los valores del catálogo se guardan en ajustes; las posiciones conservan sus copias.
    function editTemplateDefaults(t) {
      batchStyle.value = normalize({
        ...current.value,
        ...t,
        style: t.id,
        artistFont: t.artistFont || '',
        fontOverride: false,
        artistFontOverride: false,
        titlePx: t.titlePx ?? 20,
        artistPx: t.artistPx ?? 19,
        ...(settings.value.templateDefaults?.[t.id] || {}),
        customDesign: t.design ? StudioTemplateTools.clone(t.design) : null,
      });
      defaultStyleId.value = t.id;
      stylePanel.value = 'edit';
      styleAll.value = false;
      styleDialog.value = true;
    }
    function setStyleFont(key, value) {
      const target = styleCard.value;
      target[key] = value;
      target[key + 'Override'] = true;
    }
    function setStyleColor(key, value) {
      const target = styleCard.value;
      if (key === 'artistInk' && value === 'auto' && !target.graphicsInk)
        target.graphicsInk = graphicInk(target);
      target[key] = value;
      // Las copias antiguas podían vincular el artista blanco al papel.
      if (key === 'artistInk' && target.customDesign) {
        target.customDesign = {
          ...target.customDesign,
          elements: target.customDesign.elements.map((layer) =>
            layer.type === 'text' &&
            layer.field?.startsWith('artist') &&
            layer.colorRole === 'paper' &&
            layer.backgroundRole == null
              ? { ...layer, colorRole: 'artistInk', backgroundRole: 'fixed' }
              : layer,
          ),
        };
      }
    }
    function finishStyle() {
      if (defaultStyleId.value) {
        const appearance = appearanceOf(batchStyle.value);
        // La geometría sigue perteneciendo a la plantilla del catálogo.
        delete appearance.customDesign;
        settings.value.templateDefaults = {
          ...(settings.value.templateDefaults || {}),
          [defaultStyleId.value]: appearance,
        };
      }
      styleDialog.value = false;
      defaultStyleId.value = '';
    }
    function duplicateAllowed() {
      const key = (c) =>
        ['artist', 'artistB', 'a', 'b']
          .map((k) =>
            String(c[k] || '')
              .trim()
              .replace(/\s+/g, ' ')
              .toLocaleLowerCase('es'),
          )
          .join('\u0001');
      const owner = collections.value.find((c) => c.id === destinationCollection.value);
      if (!owner?.cards.some((c) => key(c) === key(draft.value))) return true;
      return window.confirm(
        'Este disco ya existe en esta lista con los mismos artistas y canciones. ¿Deseas repetirlo?',
      );
    }
    // El borrador separa los cambios pendientes del disco y de su posición.
    function openCardEditor(action = 'edit') {
      titleTarget.value = '';
      editorContext.value = view.value === 'collection' ? 'discs' : 'composition';
      editorMode.value = action;
      editorSource.value = currentItem.value?.id || current.value.id;
      draft.value = normalize({
        ...current.value,
        ...(action === 'duplicate' ? { id: uid(), number: current.value.number + '*' } : {}),
      });
      editorDialog.value = true;
      actionCardId.value = null;
    }
    function titleElement(event) {
      const text = event.target.closest('text[data-card-title]');
      return text && !text.closest('.holder-warning') ? text : null;
    }
    function openTitleEditor(event, item) {
      if (event.sourceCapabilities?.firesTouchEvents || editorDialog.value) return;
      const text = titleElement(event);
      if (!text || movingItemId.value) return;
      const field = text.dataset.cardTitle;
      const card = event.currentTarget;
      const bounds = card.getBoundingClientRect();
      const glyphs = text.getBoundingClientRect();
      const matrix = text.getScreenCTM();
      if (!bounds.width || !bounds.height || !matrix) return;
      if (titleClickTimer !== undefined) clearTimeout(titleClickTimer);
      selectCard(item.id, false);
      const tip = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      const caret = text.getCharNumAtPosition(tip);
      const font = getComputedStyle(text);
      const offset = titleOffset(item.titleOffsets?.[field]);
      inlineTitle.value = {
        id: item.id,
        field,
        value: field === 'artistCenter' ? artistName(item.card) : String(item.card[field] ?? ''),
        offset,
        initialOffset: offset,
        left: ((glyphs.left + glyphs.width / 2 - bounds.left) / bounds.width) * 100,
        top: ((glyphs.top + glyphs.height / 2 - bounds.top) / bounds.height) * 100,
        width: (glyphs.width / bounds.width) * 100,
        fontFamily: font.fontFamily,
        fontSize: parseFloat(font.fontSize) * Math.hypot(matrix.a, matrix.b),
        pageWidth: pageWidth.value,
      };
      Vue.nextTick(() => {
        const input = card.querySelector('.inline-title-editor input');
        input?.focus({ preventScroll: true });
        if (input)
          input.setSelectionRange(
            caret < 0 ? input.value.length : caret,
            caret < 0 ? input.value.length : caret,
          );
      });
    }
    // Los desplazamientos de la tarjeta se guardan en mm, al margen del zoom.
    const inlineTitleStyle = computed(() => {
      const edit = inlineTitle.value;
      if (!edit) return {};
      return {
        left:
          edit.left +
          ((edit.offset - edit.initialOffset) / effectiveSettings.value.width) * 100 +
          '%',
        top: edit.top + '%',
        '--inline-title-width': edit.width + '%',
        fontFamily: edit.fontFamily,
        fontSize: Math.max(12, (edit.fontSize * pageWidth.value) / edit.pageWidth) + 'px',
      };
    });
    let titleDrag;
    function startTitleDrag(event) {
      if (event.button !== 0 || !inlineTitle.value) return;
      const card = event.currentTarget.closest('.positioned-label');
      const width = card.getBoundingClientRect().width;
      if (!width) return;
      titleDrag = {
        id: event.pointerId,
        x: event.clientX,
        offset: inlineTitle.value.offset,
        mmPerPixel: effectiveSettings.value.width / width,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    function moveTitleDrag(event) {
      if (!inlineTitle.value || titleDrag?.id !== event.pointerId) return;
      inlineTitle.value.offset = titleOffset(
        titleDrag.offset + (event.clientX - titleDrag.x) * titleDrag.mmPerPixel,
      );
    }
    function endTitleDrag(event) {
      if (titleDrag?.id !== event.pointerId) return;
      if (event.type === 'pointercancel' && inlineTitle.value)
        inlineTitle.value.offset = titleDrag.offset;
      titleDrag = null;
    }
    function finishInlineTitle(commit) {
      const edit = inlineTitle.value;
      if (!edit) return;
      inlineTitle.value = null;
      titleDrag = null;
      if (commit) saveTitleEdit(edit.id, edit.field, edit.value, edit.offset);
    }
    let touchTitleStart;
    let previousTitleTap;
    let titleTapPending = false;
    function startTitleTap(event, item) {
      if (event.pointerType !== 'touch' || !event.isPrimary) return;
      const field = titleElement(event)?.dataset.cardTitle;
      touchTitleStart =
        field && !movingItemId.value
          ? {
              pointer: event.pointerId,
              itemId: item.id,
              field,
              x: event.clientX,
              y: event.clientY,
              time: event.timeStamp,
            }
          : null;
      if (!touchTitleStart) previousTitleTap = null;
    }
    function finishTitleTap(event, item) {
      const tap = touchTitleStart;
      if (!tap || tap.pointer !== event.pointerId) return;
      touchTitleStart = null;
      const close = (point) => Math.hypot(event.clientX - point.x, event.clientY - point.y) < 24;
      if (
        event.type === 'pointercancel' ||
        tap.itemId !== item.id ||
        event.timeStamp - tap.time > 400 ||
        !close(tap)
      ) {
        previousTitleTap = null;
        return;
      }
      if (
        previousTitleTap?.itemId === tap.itemId &&
        previousTitleTap.field === tap.field &&
        event.timeStamp - previousTitleTap.time < 450 &&
        close(previousTitleTap)
      ) {
        previousTitleTap = null;
        if (titleClickTimer !== undefined) clearTimeout(titleClickTimer);
        titleTapPending = true;
        // Deja terminar el toque antes de colocar controles interactivos bajo el dedo.
        requestAnimationFrame(() => {
          titleTapPending = false;
          openMobileTitleEditor(item, tap.field);
        });
      } else {
        previousTitleTap = { ...tap, time: event.timeStamp };
      }
    }
    function openMobileTitleEditor(item, field) {
      selectCard(item.id);
      openCardEditor();
      titleTarget.value = field;
      if (field === 'artistCenter') draft.value.artistCenter = artistName(item.card);
      titleOffsetDraft.value = titleOffset(item.titleOffsets?.[field]);
    }
    function focusTitleEditor() {
      if (titleTarget.value) document.querySelector('.card-form-modal [data-title-input]')?.focus();
    }
    const titleEditorPreview = computed(() => ({
      ...draft.value,
      titleOffsets: {
        ...currentItem.value?.titleOffsets,
        [titleTarget.value]: titleOffset(titleOffsetDraft.value),
      },
    }));
    function editCard() {
      openCardEditor('edit');
    }
    function createAtSlot(index) {
      titleTarget.value = '';
      editorContext.value = 'composition';
      if (!validPrint.value || composition.value?.items.some((i) => slotIndex(i) === index)) return;
      pendingSlot.value = index;
      insertMode.value = 'existing';
      sourceRecordId.value = '';
      sourceQuery.value = '';
      sourceCollection.value = '';
      destinationCollection.value = activeCollection.value;
      editorMode.value = 'create';
      draft.value = normalize({
        number: selectionAllocator(allCards.value)(),
        style: current.value.style,
      });
      editorDialog.value = true;
      actionCardId.value = null;
    }
    function openNewDisc() {
      titleTarget.value = '';
      editorContext.value = 'discs';
      editorMode.value = 'create';
      insertMode.value = 'new';
      destinationCollection.value = activeCollection.value;
      draft.value = normalize({ number: selectionAllocator(allCards.value)() });
      selectedItemId.value = null;
      editorDialog.value = true;
    }
    function editDisc(card) {
      selected.value = card.id;
      selectedItemId.value = null;
      openCardEditor('edit');
    }
    function saveTitleEdit(itemId, field, value, displacement) {
      const item = composition.value?.items.find((entry) => entry.id === itemId);
      const original = allCards.value.find((card) => card.id === item?.cardId);
      if (!original) return;
      const offset = titleOffset(displacement);
      const base =
        field === 'artistCenter'
          ? artistName(labelContent(original, item.text))
          : String(original[field] ?? '');
      const entered = String(value ?? '').trim();
      const title = field === 'artistCenter' && !entered ? base : entered;
      if (title !== String(item.text?.[field] ?? base)) {
        const text = { ...item.text };
        if (title === base) delete text[field];
        else text[field] = title;
        item.text = text;
      }
      if (offset !== titleOffset(item.titleOffsets?.[field])) {
        const offsets = { ...item.titleOffsets };
        if (offset) offsets[field] = offset;
        else delete offsets[field];
        item.titleOffsets = offsets;
      }
    }
    // Confirma por separado la creación del disco y la de su tarjeta en la composición.
    function saveCardEditor() {
      if (
        titleTarget.value &&
        editorMode.value === 'edit' &&
        editorContext.value === 'composition'
      ) {
        const field = titleTarget.value;
        saveTitleEdit(editorSource.value, field, draft.value[field], titleOffsetDraft.value);
        editorDialog.value = false;
        return;
      }
      if (
        editorMode.value === 'create' &&
        (editorContext.value === 'discs' || insertMode.value === 'new') &&
        !duplicateAllowed()
      )
        return;
      if (editorMode.value === 'create' && editorContext.value === 'discs') {
        const owner = collections.value.find((c) => c.id === destinationCollection.value);
        if (!owner) return;
        const number = resolveSelection(draft.value.number);
        if (number === null) return;
        const card = normalize({ ...draft.value, id: uid(), number });
        owner.cards.push(card);
        selected.value = card.id;
        editorDialog.value = false;
        notify('Disco guardado');
        return;
      }
      if (editorMode.value === 'create') {
        if (
          insertMode.value === 'existing' &&
          !allCards.value.some((c) => c.id === sourceRecordId.value)
        ) {
          notify('Elige un disco de una lista de discos.');
          return;
        }
        if (!composition.value) newComposition();
        if (composition.value.items.some((i) => slotIndex(i) === pendingSlot.value)) {
          notify('Este hueco ya está ocupado.');
          return;
        }
        let c;
        if (insertMode.value === 'existing')
          c = allCards.value.find((c) => c.id === sourceRecordId.value);
        else {
          const owner = collections.value.find((c) => c.id === destinationCollection.value);
          if (!owner) return;
          const number = resolveSelection(draft.value.number);
          if (number === null) return;
          c = normalize({ ...draft.value, id: uid(), number });
          owner.cards.push(c);
        }
        const item = {
          id: uid(),
          cardId: c.id,
          appearance: appearanceOf(draft.value),
          ...slotPosition(pendingSlot.value),
        };
        composition.value.items.push(item);
        selected.value = c.id;
        selectedItemId.value = item.id;
      } else if (editorMode.value === 'duplicate') {
        // Una copia reutiliza el vinilo original y recibe identidad, estilo y hueco propios.
        const source = composition.value?.items.find((i) => i.id === editorSource.value);
        if (!source) return;
        const occupied = new Set(composition.value.items.map(slotIndex));
        let index = 0;
        while (occupied.has(index)) index++;
        const item = {
          id: uid(),
          cardId: source.cardId,
          text: { ...source.text },
          titleOffsets: source.titleOffsets && { ...source.titleOffsets },
          appearance: appearanceOf(draft.value),
          ...slotPosition(index),
        };
        composition.value.items.push(item);
        selected.value = item.cardId;
        selectedItemId.value = item.id;
      } else {
        const item = composition.value?.items.find((i) => i.id === editorSource.value),
          original = allCards.value.find((c) => c.id === (item?.cardId || editorSource.value));
        if (!original) return;
        const number = resolveSelection(draft.value.number, original);
        if (number === null) return;
        draft.value.number = number;
        if (item && editorContext.value === 'composition') {
          // Solo se guardan diferencias de esta tarjeta; los originales siguen en Discos.
          const keys = { artist: 'artistA', artistB: 'artistB', a: 'a', b: 'b' };
          const text = Object.fromEntries(
            Object.entries(keys)
              .map(([key, stored]) => [key, stored, String(draft.value[key] || '').trim()])
              .filter(([key, , value]) => value !== String(original[key] || ''))
              .map(([, stored, value]) => [stored, value]),
          );
          if (item.text?.artistCenter !== undefined) text.artistCenter = item.text.artistCenter;
          item.text = text;
          item.appearance = appearanceOf(draft.value);
          for (const column of columns) {
            if (!(column.key in keys)) original[column.key] = draft.value[column.key];
          }
        } else {
          const content = Object.fromEntries(
            columns.map((column) => [column.key, draft.value[column.key]]),
          );
          Object.assign(original, content, appearanceOf(draft.value), {
            catalog: draft.value.catalog && StudioCatalog.normalize(draft.value.catalog),
          });
        }
        selected.value = original.id;
        selectedItemId.value = item?.id || null;
      }
      editorDialog.value = false;
      actionCardId.value = selectedItemId.value;
    }
    function requestDelete() {
      editorSource.value = currentItem.value?.id || current.value.id;
      deleteDialog.value = true;
      actionCardId.value = null;
    }
    function confirmDelete() {
      removeFromComposition(editorSource.value);
      deleteDialog.value = false;
    }
    const gridPages = computed(() => Math.max(compositionPages.value, extraPages.value, 1));
    function addSheet() {
      if (!composition.value) newComposition();
      const next = gridPages.value;
      composition.value.pages = next + 1;
      composePage.value = next;
    }
    // Borrar una hoja elimina solo sus posiciones; los vinilos siguen en Discos.
    function deleteSheet() {
      if (gridPages.value <= 1 || !composition.value) return;
      const page = composePage.value,
        count = gridPages.value;
      composition.value.items = composition.value.items.filter((item) => (item.page || 0) !== page);
      composition.value.items.forEach((item) => {
        if (item.page > page) item.page--;
      });
      composition.value.pages = count - 1;
      extraPages.value = 0;
      composePage.value = Math.min(page, count - 2);
      selectedItemId.value = null;
      deleteSheetDialog.value = false;
    }
    const compositionSlots = computed(() =>
      Array.from({ length: gridPages.value * capacity.value }, (_, index) => ({
        ...slotPosition(index),
        index,
        item: placedItems.value.find((i) => slotIndex(i) === index),
      })),
    );
    function duplicateInComposition() {
      openCardEditor('duplicate');
    }
    const collectionName = computed({
      get: () => collections.value.find((c) => c.id === activeCollection.value)?.name || '',
      set: (v) => {
        const c = collections.value.find((c) => c.id === activeCollection.value);
        if (c) c.name = v;
      },
    });
    // El editor escribe los textos en el disco y el estilo en la posición seleccionada.
    const current = computed(() => {
      const base =
        allCards.value.find((c) => c.id === selected.value) || cards.value[0] || normalize({});
      const item = currentItem.value;
      if (!item || item.cardId !== base.id || view.value === 'collection') return base;
      return new Proxy(base, {
        // Las copias del disco también deben enumerar las propiedades de su posición.
        ownKeys: (target) => [
          ...new Set([
            ...Reflect.ownKeys(target),
            ...appearanceKeys,
            'titleOffsets',
            'artistCenter',
          ]),
        ],
        getOwnPropertyDescriptor: (target, key) =>
          Reflect.getOwnPropertyDescriptor(target, key) ||
          (appearanceKeys.includes(key) || ['titleOffsets', 'artistCenter'].includes(key)
            ? { enumerable: true, configurable: true, writable: true }
            : undefined),
        get: (target, key) =>
          key === 'displayText'
            ? {}
            : key === 'titleOffsets'
              ? item.titleOffsets
              : key === 'artistCenter'
                ? item.text?.artistCenter
                : ['artist', 'artistB', 'a', 'b'].includes(key)
                  ? labelContent(target, item.text)[key]
                  : appearanceKeys.includes(key)
                    ? (item.appearance[key] ?? target[key])
                    : target[key],
        set: (target, key, value) => {
          if (appearanceKeys.includes(key)) item.appearance[key] = value;
          else target[key] = value;
          return true;
        },
      });
    });
    // --- Contextos de trabajo y operaciones sobre los discos ---
    const navigation = [
      { id: 'collection', icon: '▤', name: 'Discos' },
      { id: 'templates', icon: '◈', name: 'Diseños y plantillas' },
      { id: 'compose', icon: '▦', name: 'Composición' },
      { id: 'print', icon: '▧', name: 'Impresión y salida' },
    ];
    // Selección de tabla independiente de las posiciones de composición.
    const checkedDiscs = ref([]);
    const longCell = (card, key) => {
      fontRevision.value;
      if (!['artist', 'artistB', 'a', 'b'].includes(key) || !card[key]) return false;
      const positions = composition.value?.items.filter((item) => item.cardId === card.id) || [];
      const examples = positions.length ? positions.map(renderedCard) : [card];
      return examples.some(
        (example) => Boolean(example[key]) && labelField(example, key).truncated,
      );
    };
    function toggleVisibleDiscs(event) {
      const ids = filtered.value.map((c) => c.id);
      checkedDiscs.value = event.target.checked
        ? [...new Set([...checkedDiscs.value, ...ids])]
        : checkedDiscs.value.filter((id) => !ids.includes(id));
    }
    function deleteDiscs(all = false) {
      const ids = new Set(all ? cards.value.map((c) => c.id) : checkedDiscs.value);
      if (
        !ids.size ||
        !window.confirm(
          `¿Eliminar ${ids.size} discos${all ? ' de esta colección' : ' seleccionados'} y sus tarjetas en las composiciones? Puedes deshacerlo.`,
        )
      )
        return;
      cards.value = cards.value.filter((c) => !ids.has(c.id));
      for (const composition of compositions.value)
        composition.items = composition.items.filter((i) => !ids.has(i.cardId));
      checkedDiscs.value = [];
    }
    // Mover el disco conserva su identidad y todas sus referencias de composición.
    const moveDialog = ref(false),
      moveIds = ref([]),
      moveDestination = ref('');
    function openMove(ids = checkedDiscs.value) {
      moveIds.value = [...ids];
      moveDestination.value =
        collections.value.find((c) => c.id !== activeCollection.value)?.id || '';
      moveDialog.value = !!moveIds.value.length && !!moveDestination.value;
    }
    function confirmMove() {
      const destination = collections.value.find((c) => c.id === moveDestination.value);
      if (!destination || destination.id === activeCollection.value) return;
      const ids = new Set(moveIds.value);
      destination.cards.push(...cards.value.filter((c) => ids.has(c.id)));
      cards.value = cards.value.filter((c) => !ids.has(c.id));
      checkedDiscs.value = [];
      moveDialog.value = false;
      notify('Discos trasladados');
    }
    function renameComposition() {
      const name = window.prompt('Nombre de la composición', composition.value?.name || '');
      if (name?.trim() && composition.value) composition.value.name = name.trim();
    }
    function remove(id) {
      cards.value = cards.value.filter((c) => c.id !== id);
      compositions.value.forEach((c) => (c.items = c.items.filter((i) => i.cardId !== id)));
      if (selected.value === id) selected.value = cards.value[0]?.id;
      notify('Disco eliminado. Puedes deshacer el cambio.');
    }
    function undo() {
      const s = history.value.pop();
      if (!s) return;
      skip = true;
      restore(JSON.parse(s));
      notify('Último cambio deshecho');
    }
    // --- Geometría del papel y validación del formato ---
    const maxPaperSize = 1200;
    const customPaper = computed(() => settings.value.paper === 'custom');
    const paperSizeValid = computed(
      () =>
        !customPaper.value ||
        [settings.value.paperWidth, settings.value.paperHeight].every(
          (side) => Number.isFinite(side) && side >= 1 && side <= maxPaperSize,
        ),
    );
    function paperDimensions(s) {
      const custom =
        s.paper === 'custom' &&
        [s.paperWidth, s.paperHeight].every(
          (side) => Number.isFinite(side) && side >= 1 && side <= maxPaperSize,
        );
      const d = custom
        ? [Math.min(s.paperWidth, s.paperHeight), Math.max(s.paperWidth, s.paperHeight)]
        : { A4: [210, 297], A3: [297, 420], Letter: [215.9, 279.4] }[s.paper] || [210, 297];
      return s.orientation === 'landscape' ? [d[1], d[0]] : d;
    }
    const dimensions = computed(() => paperDimensions(settings.value));
    const gridCount = (extent, card, margin, gap) =>
      Math.max(0, Math.floor((extent - 2 * margin + gap) / (card + gap)));
    const printCols = computed(() =>
      gridCount(
        dimensions.value[0],
        effectiveSettings.value.width,
        settings.value.margin,
        settings.value.gap,
      ),
    );
    const printRows = computed(() =>
      gridCount(
        dimensions.value[1],
        effectiveSettings.value.height,
        settings.value.margin,
        settings.value.gap,
      ),
    );
    const validPrint = computed(
      () =>
        paperSizeValid.value &&
        Number.isFinite(+effectiveSettings.value.width) &&
        effectiveSettings.value.width >= 25 &&
        effectiveSettings.value.height >= 12 &&
        settings.value.gap >= 0 &&
        settings.value.margin >= 0 &&
        printCols.value > 0 &&
        printRows.value > 0,
    );
    const capacity = computed(() => Math.max(1, printCols.value * printRows.value));
    const printCards = computed(() =>
      printSource.value === 'composition'
        ? compositionCards.value
        : printSource.value === 'selected'
          ? [current.value]
          : cards.value,
    );
    const compositionPages = computed(() =>
      Math.max(
        1,
        composition.value?.pages || 1,
        ...(composition.value?.items.map((i) => (i.page || 0) + 1) || [1]),
      ),
    );
    const pageCount = computed(() =>
      printSource.value === 'composition'
        ? compositionPages.value
        : Math.ceil(printCards.value.length / capacity.value),
    );
    // La compactación es explícita: quitar una tarjeta conserva su hueco.
    function reflow(target) {
      const comp = target?.items ? target : composition.value;
      const grid = gridLayout(profileFor(comp));
      comp?.items.forEach((item, i) => Object.assign(item, positionInGrid(i, grid)));
    }
    function resetCompositionCards(all) {
      const items = all ? composition.value?.items : [currentItem.value];
      const originals = new Map(allCards.value.map((record) => [record.id, record]));
      for (const item of items || []) {
        const original = originals.get(item?.cardId);
        if (!original) continue;
        item.appearance = appearanceOf(original);
        delete item.text;
        delete item.titleOffsets;
      }
      resetCardsDialog.value = false;
      actionCardId.value = null;
      notify(all ? 'Tarjetas restablecidas' : 'Tarjeta restablecida');
    }
    function sortCompositionCards() {
      const items = composition.value?.items;
      if (!items || items.length < 2) return;
      const positioned = [...items].sort((a, b) => slotIndex(a) - slotIndex(b));
      const slots = positioned.map(slotIndex);
      const numbers = new Map(allCards.value.map((record) => [record.id, record.number]));
      positioned.sort((a, b) =>
        (numbers.get(a.cardId) ?? '').localeCompare(numbers.get(b.cardId) ?? '', 'es', {
          numeric: true,
        }),
      );
      positioned.forEach((item, index) => Object.assign(item, slotPosition(slots[index])));
      composition.value.items = positioned;
      if (currentItem.value) composePage.value = currentItem.value.page;
      actionCardId.value = null;
      notify('Tarjetas ordenadas por número de disco');
    }
    // Cambiar la hoja conserva el índice lógico de cada hueco, incluso si temporalmente no cabe.
    const gridLayout = (profile, paper = settings.value) => {
      const { width, height } = profile;
      const { margin, gap } = paper;
      const [x, y] = paperDimensions(paper);
      return {
        width: Number(width),
        height: Number(height),
        margin: Number(margin),
        gap: Number(gap),
        cols: Math.max(1, gridCount(x, Number(width), Number(margin), Number(gap))),
        rows: Math.max(1, gridCount(y, Number(height), Number(margin), Number(gap))),
      };
    };
    function remapGrid(composition, previous, next) {
      if (!previous || Object.keys(next).every((key) => previous[key] === next[key])) return;
      const { width, height, margin, gap, cols, rows } = previous;
      for (const item of composition.items) {
        const index =
          (item.page || 0) * cols * rows +
          Math.round((item.y - margin) / (height + gap)) * cols +
          Math.round((item.x - margin) / (width + gap));
        Object.assign(item, positionInGrid(Math.max(0, index), next));
      }
    }
    function migrateLegacyGrid(source, list) {
      if (!source || source.jukeboxes?.length || !rockOlaModels.includes(source.jukeboxModel))
        return;
      if (!(source.width > 0 && source.height > 0)) return;
      const old = gridLayout(source, { ...settings.value, ...source });
      for (const c of list) remapGrid(c, old, gridLayout(profileFor(c)));
    }
    migrateLegacyGrid(initialLegacySettings, compositions.value);
    const grids = () => new Map(compositions.value.map((c) => [c.id, gridLayout(profileFor(c))]));
    watch(grids, (next, previous) => {
      if (!hydrating)
        for (const c of compositions.value) {
          const layout = next.get(c.id);
          if (layout.margin >= 0 && layout.gap >= 0) remapGrid(c, previous.get(c.id), layout);
        }
      printPage.value = 1;
    });
    // La cantidad de hojas depende del espacio real disponible y del zoom.
    const workspaceWidth = ref(0),
      workspaceHeight = ref(760);
    const pageWidth = computed(() =>
      Math.max(
        120,
        Math.min(
          workspaceWidth.value || 300,
          ((workspaceHeight.value - 360) * dimensions.value[0]) / dimensions.value[1],
        ) * zoom.value,
      ),
    );
    const dragPage = ref(null);
    const visiblePageNumbers = computed(() => {
      const count = Math.max(
        1,
        Math.min(3, Math.floor(((workspaceWidth.value || 300) + 16) / (pageWidth.value + 16))),
      );
      const start =
        dragPage.value ?? Math.min(composePage.value, Math.max(0, gridPages.value - count));
      return Array.from({ length: Math.min(count, gridPages.value) }, (_, i) => start + i + 1);
    });
    if (Vue.onMounted)
      Vue.onMounted(() => {
        const measure = () => {
          workspaceWidth.value =
            document.querySelector('.canvas')?.clientWidth ||
            document.querySelector('main')?.clientWidth ||
            300;
          workspaceHeight.value = window.innerHeight;
        };
        watch(view, () => Vue.nextTick(measure));
        const observer = new ResizeObserver(measure);
        observer.observe(document.querySelector('#app'));
        window.addEventListener('resize', measure);
        measure();
        Vue.onUnmounted(() => {
          observer.disconnect();
          window.removeEventListener('resize', measure);
        });
      });
    const sheetStyle = computed(() => ({ aspectRatio: dimensions.value[0] / dimensions.value[1] }));
    const horizontalOffset = (cols) =>
      (dimensions.value[0] -
        (cols * effectiveSettings.value.width + Math.max(0, cols - 1) * settings.value.gap)) /
        2 -
      settings.value.margin;
    const compositionOffset = computed(() => horizontalOffset(Math.max(1, printCols.value)));
    const printOffset = computed(() =>
      horizontalOffset(
        printSource.value === 'composition' || settings.value.gap === 0
          ? Math.max(1, printCols.value)
          : Math.max(1, Math.min(printCols.value, printCards.value.length)),
      ),
    );
    const itemStyle = (i) => ({
      left:
        ((i.x + (view.value === 'print' ? printOffset.value : compositionOffset.value)) /
          dimensions.value[0]) *
          100 +
        '%',
      top: (i.y / dimensions.value[1]) * 100 + '%',
      width: (effectiveSettings.value.width / dimensions.value[0]) * 100 + '%',
      height: (effectiveSettings.value.height / dimensions.value[1]) * 100 + '%',
    });
    const placedItems = computed(
      () =>
        composition.value?.items
          .map((i) => ({ ...i, card: renderedCard(i) }))
          .filter((i) => i.card) || [],
    );
    // Move into a gap directly; occupied targets shift intervening cards without closing other gaps.
    function moveItem(id, to) {
      const items = composition.value?.items;
      if (!items) return;
      const moving = items.find((i) => i.id === id) || items.find((i) => i.cardId === id);
      if (!moving) return;
      const from = slotIndex(moving);
      to = Math.max(0, to);
      if (from === to) return;
      const occupied = items.find((i) => slotIndex(i) === to && i !== moving);
      if (occupied) {
        const direction = to > from ? -1 : 1;
        items
          .filter(
            (i) =>
              i !== moving &&
              slotIndex(i) >= Math.min(from, to) &&
              slotIndex(i) <= Math.max(from, to),
          )
          .forEach((i) => Object.assign(i, slotPosition(slotIndex(i) + direction)));
      }
      Object.assign(moving, slotPosition(to));
      items.sort((a, b) => slotIndex(a) - slotIndex(b));
      composePage.value = Math.floor(to / capacity.value);
    }
    function cardKey(e, item) {
      if (e.target !== e.currentTarget) return;
      const step = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -Math.max(1, printCols.value),
        ArrowDown: Math.max(1, printCols.value),
      }[e.key];
      if (step) {
        e.preventDefault();
        moveItem(item.id, slotIndex(item) + step);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectCard(item.id);
      }
    }
    // --- Reordenación por teclado, ratón y pantalla táctil ---
    let suppressCardClick = false;
    const edgeDirection = (x, rect) => (x >= rect.right - 24 ? 1 : x <= rect.left + 24 ? -1 : 0);
    function moveAcrossPage(id, direction, row) {
      const target = composePage.value + direction;
      if (target < 0 || target >= gridPages.value) return false;
      const col = direction > 0 ? 0 : Math.max(0, printCols.value - 1);
      moveItem(id, target * capacity.value + row * printCols.value + col);
      return true;
    }
    let cancelCardDrag;
    let clearDragVisual;
    // La copia fija sigue al puntero mientras las hojas y sus huecos se reorganizan.
    function liftCard(element, card, event) {
      const bounds = element.getBoundingClientRect?.();
      if (!card || !bounds?.width || !bounds.height) return;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const ghost = document.createElement('div');
      ghost.className = 'card-drag-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.innerHTML =
        '<div class="card-drag-swing">' +
        makeSvg(card, effectiveSettings.value, 'composition') +
        '</div>';
      const swing = ghost.firstElementChild;
      const grabX = event.clientX - bounds.left;
      const grabY = event.clientY - bounds.top;
      ghost.style.width = bounds.width + 'px';
      ghost.style.height = bounds.height + 'px';
      ghost.style.setProperty('--grab-x', grabX + 'px');
      ghost.style.setProperty('--grab-y', grabY + 'px');
      let x = event.clientX;
      let transform = '';
      let restTimer;
      const move = (pointer) => {
        transform = `translate3d(${pointer.clientX - grabX}px, ${pointer.clientY - grabY}px, 0)`;
        ghost.style.transform = transform;
        if (!reduced) {
          swing.style.transform = `rotate(${Math.max(-8, Math.min(8, (pointer.clientX - x) * 0.6))}deg)`;
          clearTimeout(restTimer);
          restTimer = setTimeout(() => (swing.style.transform = 'rotate(0deg)'), 90);
        }
        x = pointer.clientX;
      };
      document.body.append(ghost);
      updateHolderAlert(ghost);
      move(event);
      return {
        move,
        remove() {
          clearTimeout(restTimer);
          ghost.remove();
        },
        settle(target) {
          if (reduced || !ghost.animate || !target) return null;
          swing.style.transform = 'rotate(0deg)';
          ghost.classList.add('settling');
          return ghost.animate(
            [{ transform }, { transform: `translate3d(${target.left}px, ${target.top}px, 0)` }],
            { duration: 180, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' },
          );
        },
      };
    }
    function dragStart(e, item) {
      if (pinch || cancelCardDrag) return;
      // En móvil solo el asa inicia un arrastre; el resto permite desplazar la página.
      if (e.pointerType === 'touch' && !e.target.closest('.move-handle')) return;
      if (e.button !== 0 || e.target.closest('button:not(.move-handle),input')) return;
      const el = e.currentTarget.closest('.positioned-label') || e.currentTarget,
        startX = e.clientX,
        startY = e.clientY,
        before = JSON.stringify(snapshot());
      // Capturar el puntero en el canvas estable evita perder el gesto al cambiar de hoja.
      const capture = el.closest('.canvas') || el;
      let moved = false,
        visual,
        edgeTimer = null,
        pendingEdge = 0,
        edgeLatched = false;
      const clearEdge = () => {
        if (edgeTimer !== null) clearTimeout(edgeTimer);
        edgeTimer = null;
        pendingEdge = 0;
        dragEdge.value = 0;
      };
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 10) return;
        if (!moved) {
          clearDragVisual?.();
          moved = true;
          dragging = true;
          suppressCardClick = true;
          selected.value = item.cardId;
          selectedItemId.value = item.id;
          actionCardId.value = null;
          dragPage.value = (visiblePageNumbers.value[0] || 1) - 1;
          capture.setPointerCapture?.(e.pointerId);
          dragActive.value = true;
          visual = liftCard(el, item.card, e);
          if (visual) draggedCardId.value = item.id;
        }
        visual?.move(ev);
        ev.preventDefault();
        const sheets = [...document.querySelectorAll('.composition-sheet')];
        if (!sheets.length) return;
        let best = 0,
          dist = Infinity;
        sheets.forEach((sheet, p) => {
          const r = sheet.getBoundingClientRect(),
            // Distancia al rectángulo completo: las hojas contiguas comparten altura.
            d = Math.hypot(
              Math.max(r.left - ev.clientX, 0, ev.clientX - r.right),
              Math.max(r.top - ev.clientY, 0, ev.clientY - r.bottom),
            );
          if (d < dist) {
            dist = d;
            best = p;
          }
        });
        const r = sheets[best].getBoundingClientRect(),
          s = effectiveSettings.value;
        const col = Math.max(
          0,
          Math.min(
            printCols.value - 1,
            Math.floor(
              (((ev.clientX - r.left) / r.width) * dimensions.value[0] -
                s.margin -
                compositionOffset.value) /
                (s.width + s.gap),
            ),
          ),
        );
        const row = Math.max(
          0,
          Math.min(
            printRows.value - 1,
            Math.floor(
              (((ev.clientY - r.top) / r.height) * dimensions.value[1] - s.margin) /
                (s.height + s.gap),
            ),
          ),
        );
        const sheetPage = Number(sheets[best].dataset?.page ?? composePage.value);
        const firstRect = sheets[0].getBoundingClientRect();
        const lastRect = sheets[sheets.length - 1].getBoundingClientRect();
        const viewport = capture.getBoundingClientRect?.();
        const direction = edgeDirection(ev.clientX, {
          left: Math.max(firstRect.left, viewport?.left ?? firstRect.left),
          right: Math.min(lastRect.right, viewport?.right ?? lastRect.right),
        });
        const edgePage = Number(
          (direction > 0 ? sheets[sheets.length - 1] : sheets[0]).dataset?.page ??
            composePage.value,
        );
        if (!direction) {
          clearEdge();
          edgeLatched = false;
        }
        const canTurn =
          direction && edgePage + direction >= 0 && edgePage + direction < gridPages.value;
        if (canTurn && !edgeLatched && direction !== pendingEdge) {
          clearEdge();
          pendingEdge = direction;
          dragEdge.value = direction;
          edgeTimer = setTimeout(() => {
            edgeTimer = null;
            pendingEdge = 0;
            dragEdge.value = 0;
            edgeLatched = true;
            composePage.value = edgePage;
            if (moveAcrossPage(item.id, direction, row)) {
              dragPage.value =
                direction > 0
                  ? Math.min(composePage.value, gridPages.value - sheets.length)
                  : Math.max(0, composePage.value - sheets.length + 1);
            }
          }, 650);
        } else if (!canTurn) clearEdge();
        moveItem(item.id, sheetPage * capacity.value + row * printCols.value + col);
      };
      // Un gesto cancelado restaura el estado; un gesto completo añade un solo deshacer.
      const stop = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        cancelCardDrag = null;
        clearEdge();
        dragActive.value = false;
        dragPage.value = null;
        if (capture.hasPointerCapture?.(e.pointerId)) capture.releasePointerCapture(e.pointerId);
        if (moved) {
          if (ev.type === 'pointercancel') restore(JSON.parse(before));
          else if (JSON.stringify(snapshot()) !== before) {
            history.value.push(before);
            if (history.value.length > 30) history.value.shift();
          }
          if (visual)
            Vue.nextTick(() => {
              const target = capture.querySelector?.('.positioned-label.dragging');
              const animation = visual.settle(target?.getBoundingClientRect());
              clearDragVisual = () => {
                clearDragVisual = null;
                animation?.cancel();
                visual.remove();
                draggedCardId.value = null;
              };
              if (!animation) clearDragVisual();
              else animation.onfinish = clearDragVisual;
            });
        }
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', stop);
        window.removeEventListener('pointercancel', stop);
        Vue.nextTick(() => (dragging = false));
        setTimeout(() => (suppressCardClick = false), 100);
      };
      cancelCardDrag = () => stop({ type: 'pointercancel', pointerId: e.pointerId });
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop);
    }
    // --- Pellizco de dos dedos: cambia la vista, sin cambiar las medidas del papel. ---
    const printZoom = ref(1);
    function wheelZoom(event, surface) {
      if (
        !desktopMouse?.matches ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        dragActive.value
      )
        return;
      event.preventDefault();
      const viewport = event.currentTarget;
      const artwork = viewport.firstElementChild;
      const scale = surface === 'composition' ? zoom : printZoom;
      const old = scale.value;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1);
      const limit = surface === 'composition' ? maxZoom : 3;
      const next = Math.max(minZoom, Math.min(limit, old * Math.exp(-delta * 0.002)));
      if (next === old) return;
      const { left, top } = artwork.getBoundingClientRect();
      const x = event.clientX - left;
      const y = event.clientY - top;
      scale.value = next;
      Vue.nextTick(() => {
        const rect = artwork.getBoundingClientRect();
        viewport.scrollLeft += rect.left + x * (next / old) - event.clientX;
        viewport.scrollTop += rect.top + y * (next / old) - event.clientY;
      });
    }
    let pan;
    function startPan(event) {
      if (!desktopMouse?.matches || event.button !== 1 || event.pointerType !== 'mouse') return;
      event.preventDefault();
      const viewport = event.currentTarget;
      pan = {
        id: event.pointerId,
        x: event.clientX + viewport.scrollLeft,
        y: event.clientY + viewport.scrollTop,
      };
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add('sheet-panning');
    }
    function movePan(event) {
      if (pan?.id !== event.pointerId) return;
      event.currentTarget.scrollLeft = pan.x - event.clientX;
      event.currentTarget.scrollTop = pan.y - event.clientY;
    }
    function endPan(event) {
      if (pan?.id !== event.pointerId) return;
      pan = null;
      event.currentTarget.classList.remove('sheet-panning');
    }
    let pinch;
    const touchDistance = (touches) =>
      Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    function startPinch(event, surface) {
      if (event.touches.length !== 2) return;
      const distance = touchDistance(event.touches);
      if (!distance) return;
      touchTitleStart = null;
      previousTitleTap = null;
      gesture = null;
      cancelCardDrag?.();
      const scale = surface === 'composition' ? zoom : printZoom;
      pinch = { distance, initial: scale.value, scale };
      if (event.cancelable) event.preventDefault();
    }
    function movePinch(event) {
      if (!pinch || event.touches.length !== 2) return;
      if (event.cancelable) event.preventDefault();
      pinch.scale.value = Math.max(
        minZoom,
        Math.min(maxZoom, pinch.initial * (touchDistance(event.touches) / pinch.distance)),
      );
    }
    function endPinch(event) {
      if (event.touches.length !== 2) pinch = null;
      if (titleTapPending && event.type === 'touchend' && event.cancelable) event.preventDefault();
    }
    // --- Gestos de navegación lateral ---
    let gesture;
    function gestureStart(e) {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      gesture = {
        x: t.clientX,
        y: t.clientY,
        allowed: !!e.target.closest('.sidebar,.icon-rail') || t.clientX < 32,
      };
    }
    function gestureEnd(e) {
      if (!gesture || !e.changedTouches.length) return;
      const t = e.changedTouches[0],
        dx = t.clientX - gesture.x,
        dy = t.clientY - gesture.y;
      if (gesture.allowed && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        drawer.value = dx > 0;
        if (dx < 0) pinned.value = false;
      }
      gesture = null;
    }
    // --- Tabla de lista de discos: búsqueda, filtros y paginación ---
    const filtered = computed(() =>
      cards.value
        .filter(
          (c) =>
            columns.some((col) => plain(c[col.key] || '').includes(plain(query.value))) &&
            columns.every(
              (col) =>
                !filters.value[col.key] ||
                plain(c[col.key] || '').includes(plain(filters.value[col.key])),
            ),
        )
        .slice()
        .sort(
          (a, b) =>
            String(a[sortKey.value] || '').localeCompare(String(b[sortKey.value] || ''), 'es', {
              numeric: true,
            }) * sortDirection.value,
        ),
    );
    const totalPages = computed(() =>
      Math.max(1, Math.ceil(filtered.value.length / pageSize.value)),
    );
    const pagedCards = computed(() =>
      filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value),
    );
    watch([query, filters, pageSize], () => (page.value = 1), { deep: true });
    watch(totalPages, (n) => (page.value = Math.min(page.value, n)));
    const pickerCards = computed(() =>
      cards.value.filter((c) =>
        plain(artistName(c) + ' ' + c.a + ' ' + c.number).includes(plain(pickerQuery.value)),
      ),
    );
    watch(pickerQuery, () => (pickerPage.value = 1));
    watch([sourceQuery, sourceCollection], () => (pickerPage.value = 1));
    function togglePicked(id) {
      picked.value = picked.value.includes(id)
        ? picked.value.filter((x) => x !== id)
        : [...picked.value, id];
    }
    function sortColumn(key) {
      sortDirection.value = sortKey.value === key ? -sortDirection.value : 1;
      sortKey.value = key;
    }
    function autoCloseSidebar() {
      if (innerWidth > 900 && !pinned.value) drawer.value = false;
    }
    function mobileClose() {
      if (!pinned.value || innerWidth <= 900) drawer.value = false;
    }
    const allNavigation = [
      ...navigation,
      { id: 'transfer', icon: '⇅', name: 'Importar y exportar' },
      { id: 'settings', icon: '⚙', name: 'Ajustes' },
    ];
    // --- Copias transportables y exportación de listas de discos ---
    function saveEverything() {
      download(
        'title-studio-completo-' + new Date().toISOString().slice(0, 10) + '.json',
        JSON.stringify(snapshot(), null, 2),
        'application/json',
      );
      notify('Copia completa descargada');
    }
    function download(name, data, type) {
      const u = URL.createObjectURL(new Blob([data], { type }));
      const a = document.createElement('a');
      a.href = u;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 2000);
    }
    // Excel treats formula-like values as formulas on CSV open. Escape those cells on CSV export.
    const safeCSV = (v) => (typeof v === 'string' && /^[=+@\-]/.test(v) ? "'" + v : v);
    function exportData(type) {
      if (type === 'json') {
        if (backupScope.value === 'composition' && !composition.value) {
          notify('Crea o elige una composición antes de guardarla.');
          return;
        }
        download(
          'title-studio.json',
          JSON.stringify(
            backupScope.value === 'system'
              ? snapshot()
              : backupScope.value === 'collection'
                ? {
                    schema: 3,
                    kind: 'collection',
                    collection: collections.value.find((c) => c.id === activeCollection.value),
                  }
                : backupScope.value === 'composition'
                  ? {
                      schema: 3,
                      kind: 'composition',
                      composition: composition.value,
                      cards: [
                        ...new Map(
                          composition.value.items.map((i) => [
                            i.cardId,
                            allCards.value.find((c) => c.id === i.cardId),
                          ]),
                        ).values(),
                      ].filter(Boolean),
                      settings: settings.value,
                    }
                  : { schema: 3, kind: 'settings', settings: settings.value },
            null,
            2,
          ),
          'application/json',
        );
        return;
      }
      const rows = cards.value.map((c) =>
        Object.fromEntries(
          columns.map((col) => [
            col.label,
            type === 'csv' ? safeCSV(c[col.key] || '') : c[col.key] || '',
          ]),
        ),
      );
      const ws = XLSX.utils.json_to_sheet(rows);
      if (type === 'csv') {
        download(
          'title-studio.csv',
          '\ufeff' + XLSX.utils.sheet_to_csv(ws, { FS: ';' }),
          'text/csv;charset=utf-8',
        );
      } else {
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Discos');
        XLSX.writeFile(wb, 'title-studio.xlsx');
      }
      notify('Archivo exportado');
    }
    // --- Importación de hojas de cálculo y copias JSON ---
    const aliases = {
      number: ['seleccion', 'selection', 'number', 'numero'],
      artist: ['artista a', 'artist a', 'artista', 'artist', 'artista a'],
      a: ['cancion a', 'canción a', 'cara a', 'a', 'titulo', 'title', 'title a', 'sidea'],
      b: ['cancion b', 'canción b', 'cara b', 'b', 'title b', 'sideb'],
      artistB: ['artista b', 'artist b', 'artistb'],
      category: ['estilo musical', 'genero', 'género', 'categoria', 'category', 'genre'],
      rpm: ['velocidad', 'rpm', 'speed'],
      label: ['sello', 'label'],
      year: ['año', 'ano', 'year'],
    };
    function plain(s) {
      return String(s)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();
    }
    function prepare(rows, name) {
      if (!rows.length) throw Error('El archivo no tiene filas.');
      if (rows.length > 10000) throw Error('El máximo por importación es 10.000 discos.');
      importRows.value = rows;
      importHeaders.value = [...new Set(rows.flatMap((r) => Object.keys(r)))];
      importFile.value = name;
      mapping.value = Object.fromEntries(
        columns.map((c) => [
          c.key,
          importHeaders.value.find((h) => aliases[c.key].includes(plain(h))) || '',
        ]),
      );
      notify('Archivo leído. Revisa la asignación de columnas.');
    }
    async function readFile(file) {
      if (!file) return;
      try {
        if (file.size > 15 * 1024 * 1024) throw Error('El archivo supera los 15 MB.');
        if (/\.json$/i.test(file.name)) {
          const data = JSON.parse(await file.text());
          if (!(Array.isArray(data.collections) || Array.isArray(data.cards) || data.kind))
            throw Error('Copia JSON no válida.');
          pendingBackup.value = data;
          notify('Copia leída: revisa y confirma la carga.');
          return;
        }
        const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', codepage: 65001 });
        const ws = wb.Sheets[wb.SheetNames[0]];
        prepare(XLSX.utils.sheet_to_json(ws, { defval: '', raw: false }), file.name);
      } catch (e) {
        notify(e.message || 'No se pudo leer el archivo.');
      }
    }
    function parsePasted() {
      try {
        let wb = XLSX.read(pasted.value, { type: 'string', raw: true });
        let ws = wb.Sheets[wb.SheetNames[0]];
        const first = XLSX.utils.sheet_to_json(ws, { header: 1 })[0] || [];
        const isHeader = first.some((h) => Object.values(aliases).flat().includes(plain(h)));
        prepare(
          XLSX.utils.sheet_to_json(
            ws,
            isHeader
              ? { defval: '' }
              : { header: ['Artista', 'Cara A', 'Cara B', 'Selección'], defval: '' },
          ),
          'Datos pegados',
        );
      } catch (e) {
        notify(e.message);
      }
    }
    function commitImport() {
      if (!mapping.value.artist || !mapping.value.a) {
        notify('Asigna como mínimo Artista y Cara A.');
        return;
      }
      const rows = importRows.value
        .filter(
          (r) =>
            String(r[mapping.value.artist] || '').trim() || String(r[mapping.value.a] || '').trim(),
        )
        .map((r) =>
          normalize(
            Object.fromEntries(
              columns.map((c) => [c.key, String(r[mapping.value[c.key]] ?? '').slice(0, 300)]),
            ),
          ),
        );
      if (!rows.length) {
        notify('No hay filas con datos.');
        return;
      }
      try {
        prepareImportedSelections(rows, allCards.value);
      } catch (error) {
        notify(error.message);
        return;
      }
      cards.value.push(...rows);
      selected.value = rows[0].id;
      importRows.value = [];
      notify(rows.length + ' discos añadidos a la lista de discos.');
      view.value = 'collection';
    }
    // Valida estructura, medidas e identificadores antes de sustituir datos locales.
    function validateBackup(s) {
      if (!s || typeof s !== 'object') throw Error('Copia no válida');
      if (s.settings) {
        const q = s.settings;
        for (const k of ['width', 'height', 'margin', 'gap'])
          if (q[k] !== undefined && (!Number.isFinite(q[k]) || q[k] < 0 || q[k] > 420))
            throw Error('Medida no válida: ' + k);
        if (q.orientation && !['portrait', 'landscape'].includes(q.orientation))
          throw Error('Orientación no válida');
      }
      if (s.settings?.customTemplates) {
        if (!Array.isArray(s.settings.customTemplates) || s.settings.customTemplates.length > 100)
          throw Error('Máximo 100 plantillas propias.');
        s.settings.customTemplates = s.settings.customTemplates.map((t) =>
          StudioTemplateTools.normalizeTemplate(t),
        );
      }
      for (const group of s.collections ||
        (s.collection ? [s.collection] : s.cards ? [{ cards: s.cards }] : []))
        for (const card of group.cards || [])
          if (card.customDesign)
            card.customDesign = StudioTemplateTools.normalizeDesign(card.customDesign);
      for (const composition of s.compositions || (s.composition ? [s.composition] : []))
        for (const item of composition.items || [])
          if (item.appearance?.customDesign)
            item.appearance.customDesign = StudioTemplateTools.normalizeDesign(
              item.appearance.customDesign,
            );
      const groups =
        s.collections || (s.collection ? [s.collection] : s.cards ? [{ cards: s.cards }] : []);
      for (const group of groups) {
        if (!Array.isArray(group.cards) || group.cards.length > 10000)
          throw Error('Lista de discos no válida');
        for (const c of group.cards) {
          if (
            !c ||
            typeof c.artist !== 'string' ||
            typeof c.a !== 'string' ||
            typeof c.b !== 'string'
          )
            throw Error('Disco no válido');
        }
      }
      if (s.collections) {
        if (
          !s.collections.length ||
          s.collections.some((c) => typeof c.id !== 'string' || typeof c.name !== 'string')
        )
          throw Error('Listas de discos no válidas');
        const ids = s.collections.flatMap((c) => c.cards.map((r) => r.id));
        if (ids.some((id) => typeof id !== 'string') || new Set(ids).size !== ids.length)
          throw Error('Identificadores de disco no válidos');
      }
      for (const c of s.compositions || (s.composition ? [s.composition] : [])) {
        if (!c || !Array.isArray(c.items) || typeof c.name !== 'string')
          throw Error('Composición no válida');
        for (const i of c.items)
          if (
            typeof i.cardId !== 'string' ||
            !Number.isFinite(i.x) ||
            !Number.isFinite(i.y) ||
            !Number.isInteger(i.page) ||
            i.page < 0
          )
            throw Error('Posición de tarjeta no válida');
      }
    }
    function loadBackup() {
      const s = pendingBackup.value;
      if (!s) return;
      try {
        validateBackup(s);
        hydrating = true;
        if (s.collections) {
          if (!s.collections.length || s.collections.some((c) => !Array.isArray(c.cards)))
            throw Error('Listas de discos no válidas');
          restore(s);
        } else if (s.kind === 'settings') {
          const previous = grids();
          settings.value = { ...settings.value, ...s.settings };
          settings.value.jukeboxes = readJukeboxes(s.settings || settings.value);
          assignLegacyProfiles(compositions.value);
          for (const c of compositions.value)
            remapGrid(c, previous.get(c.id), gridLayout(profileFor(c)));
          selectJukebox(profileFor(composition.value).id);
        } else if (s.kind === 'composition') {
          // Una copia parcial remapea referencias para evitar colisiones con los discos existentes.
          const idmap = new Map();
          const imported = (s.cards || []).map((c) => {
            const n = normalize({ ...c, id: uid() });
            idmap.set(c.id, n.id);
            return n;
          });
          prepareImportedSelections(imported, allCards.value);
          cards.value.push(...imported);
          const c = {
            ...s.composition,
            id: uid(),
            items: s.composition.items
              .map((i) => ({
                ...i,
                id: uid(),
                appearance:
                  i.appearance ||
                  appearanceOf((s.cards || []).find((c) => c.id === i.cardId) || normalize({})),
                cardId: idmap.get(i.cardId),
              }))
              .filter((i) => i.cardId),
          };
          const previous = grids();
          const projectProfiles = settings.value.jukeboxes;
          const sourceSettings = {
            ...settings.value,
            ...s.settings,
            jukeboxes: s.settings?.jukeboxes,
          };
          const sourceProfiles = readJukeboxes(sourceSettings);
          const sourceProfile =
            sourceProfiles.find((profile) => profile.id === c.jukeboxId) || sourceProfiles[0];
          const identical = settings.value.jukeboxes.find((profile) =>
            Object.keys(sourceProfile).every(
              (key) => key === 'id' || profile[key] === sourceProfile[key],
            ),
          );
          const targetProfile = identical || { ...sourceProfile, id: uid() };
          settings.value = { ...settings.value, ...s.settings, jukeboxes: projectProfiles };
          if (!identical) projectProfiles.push(targetProfile);
          for (const existing of compositions.value) {
            remapGrid(existing, previous.get(existing.id), gridLayout(profileFor(existing)));
          }
          c.jukeboxId = targetProfile.id;
          const sourceGeometry =
            !s.settings?.jukeboxes?.length && s.settings?.width > 0 && s.settings?.height > 0
              ? s.settings
              : sourceProfile;
          remapGrid(c, gridLayout(sourceGeometry, sourceSettings), gridLayout(targetProfile));
          compositions.value.push(c);
          activeComposition.value = c.id;
        } else {
          const old = s.collection || { name: 'Discos importados', cards: s.cards };
          const c = {
            id: uid(),
            name: old.name,
            cards: old.cards.map((c) => normalize({ ...c, id: uid() })),
          };
          prepareImportedSelections(c.cards, allCards.value);
          collections.value.push(c);
          activeCollection.value = c.id;
        }
        pendingBackup.value = null;
        if (!reportRepeatedSelections()) notify('Copia cargada.');
      } catch (e) {
        notify(e.message);
      } finally {
        Vue.nextTick(() => (hydrating = false));
      }
    }
    // --- Salida física en PDF ---
    // Congela contenido y medidas para que la salida no cambie mientras se genera.
    function printJob() {
      const s = { ...effectiveSettings.value },
        dims = [...dimensions.value],
        per = capacity.value;
      const pages = Array.from({ length: pageCount.value }, (_, i) =>
        printSource.value === 'composition'
          ? placedItems.value.filter((x) => x.page === i)
          : printCards.value.slice(i * per, (i + 1) * per).map((card, k) => ({
              card,
              x: s.margin + (k % printCols.value) * (s.width + s.gap),
              y: s.margin + Math.floor(k / printCols.value) * (s.height + s.gap),
            })),
      );
      return {
        s,
        dims,
        pages: JSON.parse(
          JSON.stringify(
            pages.map((items) => items.map((item) => ({ ...item, x: item.x + printOffset.value }))),
          ),
        ),
      };
    }
    const pdfBusy = ref(false);
    async function exportPdf() {
      if (!validPrint.value || !printCards.value.length || pdfBusy.value) return;
      pdfBusy.value = true;
      try {
        const job = printJob();
        const bytes = await StudioPDF.create(job, makeCardArtwork);
        download(
          'title-studio-' + job.s.paper + '-' + job.s.orientation + '-1a1.pdf',
          bytes,
          'application/pdf',
        );
        notify('PDF descargado con medidas 1:1');
      } catch (e) {
        notify('No se pudo generar el PDF: ' + e.message);
      } finally {
        pdfBusy.value = false;
      }
    }
    const previewItems = computed(() =>
      printSource.value === 'composition'
        ? placedItems.value.filter((i) => i.page === printPage.value - 1)
        : printCards.value
            .slice((printPage.value - 1) * capacity.value, printPage.value * capacity.value)
            .map((card, k) => ({
              card,
              x:
                settings.value.margin +
                (k % Math.max(1, printCols.value)) *
                  (effectiveSettings.value.width + settings.value.gap),
              y:
                settings.value.margin +
                Math.floor(k / Math.max(1, printCols.value)) *
                  (effectiveSettings.value.height + settings.value.gap),
            })),
    );
    const printHasGutters = computed(() => StudioPDF.hasGutters(settings.value));
    const previewPageItems = computed(() =>
      validPrint.value
        ? previewItems.value.map((item) => ({ ...item, x: item.x + printOffset.value }))
        : [],
    );
    const printMarks = computed(() => {
      const s = effectiveSettings.value;
      return validPrint.value ? StudioPDF.marks(s, dimensions.value, previewPageItems.value) : [];
    });
    const printBleeds = computed(() =>
      StudioPDF.bleeds(effectiveSettings.value, dimensions.value, previewPageItems.value),
    );
    watch([printSource, activeComposition, activeCollection], () => (printPage.value = 1));
    watch(
      gridPages,
      (count) => {
        composePage.value = Math.min(composePage.value, count - 1);
      },
      { immediate: true },
    );
    watch(activeComposition, () => {
      if (!hydrating) composePage.value = 0;
    });
    const visibleColumns = computed(() =>
      columns.filter((column) => columnKeys.value.includes(column.key)),
    );
    const mobileArtist = (card) =>
      artistName({
        artist: columnKeys.value.includes('artist') ? card.artist : '',
        artistB: columnKeys.value.includes('artistB') ? card.artistB : '',
      });
    watch(
      columnKeys,
      (keys) => {
        for (const key of Object.keys(filters.value))
          if (!keys.includes(key)) delete filters.value[key];
      },
      { deep: true },
    );
    // --- Catálogo propio: las posiciones conservan una copia independiente del diseño ---
    const catalogTemplates = computed(() => [
      ...templates,
      ...(settings.value.customTemplates || []),
    ]);
    const designerDialog = ref(false),
      designerInitial = ref(null),
      designerSession = ref(0);
    function openTemplateDesigner(template = null) {
      try {
        const base = template && {
          ...template,
          ...(settings.value.templateDefaults?.[template.id] || {}),
          titlePx: template.titlePx ?? 20,
          artistPx: template.artistPx ?? 19,
        };
        if (template && !template.design) {
          const sample = normalize({
            ...base,
            style: template.id,
            customDesign: null,
            designBindings: true,
            artist: 'Artista A / Artista B',
            artistB: '',
            a: 'Título de la cara A',
            b: 'Título de la cara B',
            category: 'ROCK & ROLL',
            rpm: '45 RPM',
            number: 'A1',
            showGenre: true,
            showRpm: true,
            showNumber: true,
          });
          designerInitial.value = StudioTemplateTools.fromBuiltinSvg(
            makeSvg(sample, { width: 76, height: 38, rpm: '45 RPM' }),
            {
              ...base,
              ink: sample.ink,
              paper: sample.paper,
              artistInk: sample.artistInk,
              font: sample.font,
              graphicsInk: graphicInk(sample),
              name: template.name + ' (copia)',
            },
          );
        } else {
          designerInitial.value = base ? StudioTemplateTools.clone(base) : null;
        }
      } catch (error) {
        notify('No se pudo abrir la plantilla: ' + error.message);
        return;
      }
      designerSession.value++;
      designerDialog.value = true;
    }
    function saveTemplateDesign(template) {
      const clean = StudioTemplateTools.normalizeTemplate(template);
      clean.id ||= 'custom-' + uid();
      const own = [...(settings.value.customTemplates || [])];
      const index = own.findIndex((t) => t.id === clean.id);
      if (index < 0 && own.length >= 100) {
        notify('Máximo 100 plantillas propias. Elimina alguna antes de guardar.');
        return;
      }
      if (index < 0) own.push(clean);
      else own[index] = clean;
      settings.value.customTemplates = own;
      // Los ajustes anteriores no deben reemplazar un diseño recién editado.
      if (settings.value.templateDefaults) delete settings.value.templateDefaults[clean.id];
      designerDialog.value = false;
      templateFilter.value = 'Mis plantillas';
      notify('Plantilla guardada');
    }
    function copyTemplateDesign(template) {
      const copy = StudioTemplateTools.clone(template);
      copy.id = '';
      copy.name += ' (copia)';
      openTemplateDesigner(copy);
    }
    function deleteTemplateDesign(template) {
      if (
        !window.confirm(
          '¿Eliminar esta plantilla del catálogo? Las tarjetas ya colocadas se conservarán.',
        )
      )
        return;
      settings.value.customTemplates = (settings.value.customTemplates || []).filter(
        (t) => t.id !== template.id,
      );
      if (settings.value.templateDefaults) delete settings.value.templateDefaults[template.id];
      notify('Plantilla eliminada del catálogo');
    }
    // --- API expuesta a la plantilla Vue ---
    return {
      openPicker,
      pickAllResults,
      openNewDisc,
      editDisc,
      editSelection,
      editorContext,
      composePage,
      deleteSheetDialog,
      deleteSheet,
      groupDialog,
      groupName,
      groupEditing,
      renameCollection,
      saveGroup,
      artistName,
      printJob,
      customPaper,
      paperSizeValid,
      maxPaperSize,
      columnKeys,
      visibleColumns,
      catalogTitle,
      catalogSources,
      catalogFailures,
      catalogResultCover,
      catalogSuggestions,
      catalogCorrection,
      catalogResults,
      catalogEdition,
      catalogTrackA,
      catalogTrackB,
      catalogBusy,
      catalogMessage,
      searchCatalog,
      selectCatalogEdition,
      applyCatalogEdition,
      catalogChecks,
      catalogKey,
      linkDisc,
      retryDisc,
      catalogSevenOnly,
      playingCatalog,
      catalogAudio,
      playCatalog,
      catalogPlaybackError,
      mobileArtist,
      openStyleAll,
      shuffleStyles,
      sortCompositionCards,
      resetCardsDialog,
      resetCompositionCards,
      styleAll,
      dismissCardActions,
      dragActive,
      draggedCardId,
      dragEdge,
      edgeDirection,
      moveAcrossPage,
      previewRecord,
      templatePreview: (t, c, sampleMeta = false) => {
        fontRevision.value;
        return templatePreview(
          { ...t, ...(settings.value.templateDefaults?.[t.id] || {}) },
          c,
          effectiveSettings.value,
          sampleMeta,
        );
      },
      selectedItemId,
      currentItem,
      insertMode,
      sourceCollection,
      sourceQuery,
      sourceRecordId,
      destinationCollection,
      sourceRecords,
      batchRecords,
      chooseSource,
      movingItemId,
      beginMove,
      moveToSlot,
      slotClick,
      openStyle,
      stylePanel,
      defaultStyleId,
      editTemplateDefaults,
      finishStyle,
      setStyleColor,
      inkBackdrop,
      setStyleFont,
      styleFonts,
      styleTextSizes,
      styleTextCustomized,
      sideBSizes,
      resetStyleTextSize,
      songSizeInput,
      artistSizeInput,
      styleCard,
      useTemplate,
      actionCardId,
      editorDialog,
      deleteDialog,
      editorMode,
      draft,
      openCardEditor,
      saveCardEditor,
      editorOriginal,
      titleTarget,
      titleOffsetDraft,
      titleEditorPreview,
      openTitleEditor,
      inlineTitle,
      inlineTitleStyle,
      finishInlineTitle,
      startTitleDrag,
      moveTitleDrag,
      endTitleDrag,
      startTitleTap,
      finishTitleTap,
      focusTitleEditor,
      editorOverflow,
      requestDelete,
      confirmDelete,
      addSheet,
      styleDialog,
      selectCard,
      editCard,
      createAtSlot,
      compositionSlots,
      gridPages,
      extraPages,
      duplicateInComposition,
      slotIndex,
      saveEverything,
      pdfBusy,
      exportPdf,
      allNavigation,
      gestureStart,
      startPinch,
      movePinch,
      endPinch,
      wheelZoom,
      startPan,
      movePan,
      endPan,
      printZoom,
      printMarks,
      printBleeds,
      printHasGutters,
      usesHolderMask,
      rockOlaModels,
      setJukeboxModel,
      minZoom,
      maxZoom,
      zoomOptions,
      releaseInfo: globalThis.StudioRelease || { version: '', recent: [], history: [] },
      gestureEnd,
      moveItem,
      cardKey,
      autoCloseSidebar,
      collections,
      activeCollection,
      collectionName,
      newCollection,
      deleteCollection,
      compositions,
      activeComposition,
      composition,
      compositionCards,
      newComposition,
      openCompositionDialog,
      compositionDialog,
      newCompositionJukebox,
      effectiveSettings,
      editingJukeboxId,
      jukeboxDraft,
      selectJukebox,
      saveJukebox,
      deleteJukebox,
      deleteComposition,
      copyComposition,
      addToComposition,
      removeFromComposition,
      reflow,
      placedItems,
      compositionPages,
      itemStyle,
      dragStart,
      dimensions,
      pinned,
      page,
      pageSize,
      filters,
      sortKey,
      sortDirection,
      sortColumn,
      totalPages,
      pagedCards,
      checkedDiscs,
      moveDialog,
      moveIds,
      moveDestination,
      openMove,
      confirmMove,
      renameComposition,
      longCell,
      toggleVisibleDiscs,
      deleteDiscs,
      picked,
      togglePicked,
      picker,
      pickerQuery,
      pickerPage,
      pickerCards,
      printSource,
      printPage,
      previewItems,
      backupScope,
      pendingBackup,
      loadBackup,
      get templates() {
        return catalogTemplates.value;
      },
      designerDialog,
      designerInitial,
      designerSession,
      openTemplateDesigner,
      saveTemplateDesign,
      copyTemplateDesign,
      deleteTemplateDesign,
      activePalette,
      savePaletteColor,
      removePaletteColor,
      fontOptions,
      columns,
      cards,
      settings,
      selected,
      current,
      view,
      drawer,
      mode,
      zoom,
      query,
      templateFilter,
      saveStatus,
      snackbar,
      message,
      history,
      importRows,
      importHeaders,
      mapping,
      importFile,
      pasted,
      navigation,
      genres: [
        'HIT TUNES',
        'ROCK & ROLL',
        'RHYTHM & BLUES',
        'OLD FAVORITES',
        'JAZZ',
        'POP',
        'COUNTRY',
        'WALTZ / VARIETY',
        'EXTENDED PLAY',
      ],
      pageTitle: computed(() => allNavigation.find((n) => n.id === view.value)?.name || 'Discos'),
      filtered,
      visibleTemplates: computed(() =>
        catalogTemplates.value.filter(
          (t) =>
            !t.hidden && (templateFilter.value === 'Todos' || t.group === templateFilter.value),
        ),
      ),
      printCols,
      printRows,
      validPrint,
      printCards,
      pageCount,
      sheetStyle,
      visiblePageNumbers,
      pageWidth,
      remove,
      undo,
      mobileClose,
      svg: (c, holderView, holderKey) => {
        fontRevision.value;
        return makeSvg(c, effectiveSettings.value, holderView, holderKey);
      },
      applyAll: () => {
        const appearance = appearanceOf(styleAll.value ? batchStyle.value : current.value);
        composition.value?.items.forEach((i) => (i.appearance = { ...appearance }));
        styleDialog.value = false;
        styleAll.value = false;
        notify('Estilo aplicado a esta composición');
      },
      renumber: () => {
        const others = collections.value
          .filter((group) => group.id !== activeCollection.value)
          .flatMap((group) => group.cards);
        const allocate = selectionAllocator(others);
        cards.value.forEach((card) => (card.number = allocate()));
        notify('Selecciones renumeradas');
      },
      exportData,
      readFile,
      parsePasted,
      commitImport,
      exportSample: () =>
        download(
          'plantilla-title-studio.csv',
          '\ufeffSelección;Artista;Cara A;Cara B;Artista B;Categoría;Sello;Año\nA1;Elvis Presley;Jailhouse Rock;Treat Me Nice;;ROCK & ROLL;RCA Victor;1957',
          'text/csv;charset=utf-8',
        ),
    };
  },
})
  .use(
    Vuetify.createVuetify({
      theme: {
        defaultTheme: 'studio',
        themes: {
          studio: {
            dark: false,
            colors: {
              primary: '#b9553b',
              secondary: '#213d36',
              background: '#f7f7f2',
              surface: '#ffffff',
            },
          },
        },
      },
      defaults: { VBtn: { rounded: 'lg', elevation: 0 } },
    }),
  )
  .component('genre-select', globalThis.StudioComponents.GenreSelect)
  .component('record-fields', globalThis.StudioComponents.RecordFields)
  .component('catalog-media', globalThis.StudioComponents.CatalogMedia)
  .component('font-picker', globalThis.StudioComponents.FontPicker)
  .component('color-picker', globalThis.StudioComponents.ColorPicker)
  .component('template-designer', globalThis.StudioComponents.TemplateDesigner)
  .mount('#app');
