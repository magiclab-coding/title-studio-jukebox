/* Salida vectorial con coordenadas físicas en puntos. */
globalThis.StudioPDF = {
  hasGutters({ gap }) {
    return gap >= 4;
  },
  bleedAmount(s) {
    return s.bleed && StudioPDF.hasGutters(s) ? 1 : 0;
  },
  // El sangrado solo añade papel de color. La imagen conserva su tamaño de corte.
  bleeds(s, [paperWidth, paperHeight], items) {
    const bleed = StudioPDF.bleedAmount(s);
    if (!bleed) return [];
    return items.flatMap(({ x, y, card }) => {
      if (card.paper === 'transparent') return [];
      const left = Math.max(0, x - bleed);
      const top = Math.max(0, y - bleed);
      return [
        {
          x: left,
          y: top,
          width: Math.min(paperWidth, x + s.width + bleed) - left,
          height: Math.min(paperHeight, y + s.height + bleed) - top,
          fill: /^#[0-9a-f]{6}$/i.test(card.paper) ? card.paper : '#ffffff',
        },
      ];
    });
  },
  // Coordenadas en mm. Cada segmento termina antes de la zona de las tarjetas.
  marks(s, [paperWidth, paperHeight], items) {
    if (!items.length) return [];
    const { width, height, gap } = s;
    const mm = (value) => +value.toFixed(5);
    const xEdges = [...new Set(items.flatMap(({ x }) => [mm(x), mm(x + width)]))];
    const yEdges = [...new Set(items.flatMap(({ y }) => [mm(y), mm(y + height)]))];
    const sides = [
      { depth: Math.min(...yEdges), extent: paperWidth, cuts: xEdges, point: (a, d) => [a, d] },
      {
        depth: paperHeight - Math.max(...yEdges),
        extent: paperWidth,
        cuts: xEdges,
        point: (a, d) => [a, paperHeight - d],
      },
      { depth: Math.min(...xEdges), extent: paperHeight, cuts: yEdges, point: (a, d) => [d, a] },
      {
        depth: paperWidth - Math.max(...xEdges),
        extent: paperHeight,
        cuts: yEdges,
        point: (a, d) => [paperWidth - d, a],
      },
    ];
    const marks = [];
    const bleed = StudioPDF.bleedAmount(s);
    for (const { depth, extent, cuts, point } of sides) {
      const end = Math.min(depth - 0.7 - bleed, 10);
      const start = Math.max(Math.min(3, end / 2), end - 5);
      if (end - start < 0.6) continue;
      for (const position of cuts) {
        marks.push([...point(position, start), ...point(position, end)]);
      }
      const mid = extent / 2;
      const middle = (start + end) / 2;
      marks.push(
        [...point(mid, start), ...point(mid, end)],
        [...point(mid - 1.25, middle), ...point(mid + 1.25, middle)],
      );
    }
    const slot = (x, y) => `${mm(x)},${mm(y)}`;
    const occupied = new Set(items.map(({ x, y }) => slot(x, y)));
    if (gap === 0) {
      // Una unión interior lleva una sola cruceta si las cuatro posiciones están ocupadas.
      for (const { x, y } of items) {
        const right = mm(x + width);
        const bottom = mm(y + height);
        if (
          occupied.has(slot(right, y)) &&
          occupied.has(slot(x, bottom)) &&
          occupied.has(slot(right, bottom))
        ) {
          marks.push([right - 1.25, bottom, right + 1.25, bottom]);
          marks.push([right, bottom - 1.25, right, bottom + 1.25]);
        }
      }
    } else if (StudioPDF.hasGutters(s)) {
      // Solo los huecos entre tarjetas vecinas llevan trazos interiores.
      const clearance = 0.25 + bleed;
      for (const { x, y } of items) {
        if (occupied.has(slot(x + width + gap, y))) {
          for (const edge of [y, y + height]) {
            marks.push([x + width + clearance, edge, x + width + gap - clearance, edge]);
          }
        }
        if (occupied.has(slot(x, y + height + gap))) {
          for (const edge of [x, x + width]) {
            marks.push([edge, y + height + clearance, edge, y + height + gap - clearance]);
          }
        }
      }
    }
    return marks;
  },
  async create({ s, dims, pages }, makeSvg) {
    await document.fonts?.ready;
    const { PDFDocument, drawSvg, pdfFonts } = await import('./vendor/pdf-export.js');
    const pt = (mm) => (mm * 72) / 25.4;
    const pdf = new PDFDocument({ autoFirstPage: false, margin: 0, pdfVersion: '1.7' });
    pdf._root.data.ViewerPreferences = pdf.ref({ PrintScaling: 'None' });

    const result = new Promise((resolve, reject) => {
      const parts = [];
      pdf.on('data', (part) => parts.push(part));
      pdf.on('error', reject);
      pdf.on('end', () => resolve(new Blob(parts, { type: 'application/pdf' })));
    });
    for (const [family, encoded] of Object.entries(pdfFonts))
      pdf.registerFont(family, Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)).buffer);
    const fontCallback = (stack) => {
      const family = stack
        .split(',')[0]
        .trim()
        .replace(/^['"]|['"]$/g, '');
      if (Object.hasOwn(pdfFonts, family)) return family;
      if (/georgia|times|^serif$/i.test(family)) return 'Playfair Display';
      if (/courier|monospace/i.test(family)) return 'Courier Prime';
      return 'DM Sans';
    };
    const parser = new DOMParser();
    const convertedImages = new Map();
    const width = pt(s.width);
    const height = pt(s.height);
    for (const items of pages) {
      pdf.addPage({ size: dims.map(pt), margin: 0 });
      for (const bleed of StudioPDF.bleeds(s, dims, items)) {
        pdf.rect(pt(bleed.x), pt(bleed.y), pt(bleed.width), pt(bleed.height)).fill(bleed.fill);
      }
      for (const item of items) {
        const card = parser.parseFromString(makeSvg(item.card, s), 'image/svg+xml').documentElement;
        card.setAttribute('width', width);
        card.setAttribute('height', height);
        card.querySelectorAll('style').forEach((style) => style.remove());
        // PDFKit accepts PNG/JPEG. Convert only imported artwork it cannot embed directly.
        for (const image of card.querySelectorAll('image')) {
          const source = image.getAttribute('href');
          if (!source || !/^data:image\/(svg\+xml|webp)[;,]/i.test(source)) continue;
          if (!convertedImages.has(source)) {
            const bitmap = new Image();
            bitmap.src = source;
            await bitmap.decode();
            const canvas = document.createElement('canvas');
            const scale = Math.min(1, 1800 / Math.max(bitmap.naturalWidth, bitmap.naturalHeight));
            canvas.width = Math.max(1, Math.round(bitmap.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(bitmap.naturalHeight * scale));
            canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            convertedImages.set(source, canvas.toDataURL('image/png'));
          }
          image.setAttribute('href', convertedImages.get(source));
        }
        pdf.save().rect(pt(item.x), pt(item.y), width, height).clip();
        drawSvg(pdf, card, pt(item.x), pt(item.y), {
          width,
          height,
          fontCallback,
          assumePt: true,
        });
        pdf.restore();
      }
      if (s.guides) {
        pdf.lineWidth(pt(0.18)).strokeColor('#404040');
        for (const [x1, y1, x2, y2] of StudioPDF.marks(s, dims, items))
          pdf.moveTo(pt(x1), pt(y1)).lineTo(pt(x2), pt(y2));
        pdf.stroke();
      }
    }
    pdf.end();
    return result;
  },
};
