/* Self-contained PDF writer. Physical coordinates in points, no browser print layout.
   Labels are rasterized at 600 dpi; each canvas is released before the next label. */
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
    if (StudioPDF.hasGutters(s)) {
      // Solo los huecos entre tarjetas vecinas llevan trazos interiores.
      const clearance = 0.25 + bleed;
      const slot = (x, y) => `${mm(x)},${mm(y)}`;
      const occupied = new Set(items.map(({ x, y }) => slot(x, y)));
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
    // --- Objetos PDF y conversión de milímetros a puntos ---
    const enc = new TextEncoder(),
      objects = [null],
      pt = (n) => ((n * 72) / 25.4).toFixed(5);
    const add = (data) => {
      objects.push(typeof data === 'string' ? enc.encode(data) : data);
      return objects.length - 1;
    };
    const cat = (parts) => {
      const n = parts.reduce((a, p) => a + p.length, 0),
        out = new Uint8Array(n);
      let k = 0;
      for (const p of parts) {
        out.set(p, k);
        k += p.length;
      }
      return out;
    };
    // Length cuenta bytes, no caracteres: los datos de imagen también son binarios.
    const stream = (dict, data) =>
      cat([
        enc.encode(`<< ${dict} /Length ${data.length} >>\nstream\n`),
        data,
        enc.encode('\nendstream'),
      ]);
    const catalog = add(''),
      root = add(''),
      ids = [];
    // --- Rasterización de etiquetas y composición de cada página ---
    for (const items of pages) {
      const resources = [],
        commands = [];
      for (const { x, y, width, height, fill } of StudioPDF.bleeds(s, dims, items)) {
        const rgb = fill
          .slice(1)
          .match(/../g)
          .map((channel) => (parseInt(channel, 16) / 255).toFixed(5));
        commands.push(
          `q ${rgb.join(' ')} rg ${pt(x)} ${pt(dims[1] - y - height)} ${pt(width)} ${pt(height)} re f Q`,
        );
      }
      for (const [index, item] of items.entries()) {
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil((s.width / 25.4) * 600);
        canvas.height = Math.ceil((s.height / 25.4) * 600);
        const url = URL.createObjectURL(
          new Blob([makeSvg(item.card, s)], { type: 'image/svg+xml' }),
        );
        try {
          const img = new Image();
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = () => reject(Error('No se pudo leer una etiqueta'));
            img.src = url;
          });
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const raw = atob(canvas.toDataURL('image/jpeg', 0.98).split(',')[1]),
            bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
          const id = add(
            stream(
              `/Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,
              bytes,
            ),
          );
          resources.push(`/L${index} ${id} 0 R`);
          // PDF usa el origen inferior izquierdo; la composición usa el superior izquierdo.
          commands.push(
            `q ${pt(s.width)} 0 0 ${pt(s.height)} ${pt(item.x)} ${pt(dims[1] - item.y - s.height)} cm /L${index} Do Q`,
          );
        } finally {
          // Libera cada imagen antes de procesar la siguiente para limitar memoria en móvil.
          URL.revokeObjectURL(url);
          canvas.width = canvas.height = 0;
        }
      }
      if (s.guides) {
        const segments = StudioPDF.marks(s, dims, items);
        if (segments.length) {
          commands.push(
            'q 0.25 G ' + pt(0.18) + ' w',
            ...segments.map(
              ([x1, y1, x2, y2]) =>
                `${pt(x1)} ${pt(dims[1] - y1)} m ${pt(x2)} ${pt(dims[1] - y2)} l`,
            ),
            'S Q',
          );
        }
      }
      const content = add(stream('', enc.encode(commands.join('\n'))));
      ids.push(
        add(
          `<< /Type /Page /Parent ${root} 0 R /MediaBox [0 0 ${pt(dims[0])} ${pt(dims[1])}] /Resources << /XObject << ${resources.join(' ')} >> >> /Contents ${content} 0 R >>`,
        ),
      );
    }
    // --- Árbol de páginas y preferencia de impresión sin escalado ---
    objects[catalog] = enc.encode(
      `<< /Type /Catalog /Pages ${root} 0 R /ViewerPreferences << /PrintScaling /None >> >>`,
    );
    objects[root] = enc.encode(
      `<< /Type /Pages /Count ${ids.length} /Kids [${ids.map((i) => i + ' 0 R').join(' ')}] >>`,
    );
    // --- Tabla de referencias cruzadas ---
    // Cada desplazamiento apunta al primer byte de su objeto dentro del archivo final.
    const parts = [enc.encode('%PDF-1.4\n')],
      offsets = [0];
    let length = parts[0].length;
    for (let i = 1; i < objects.length; i++) {
      offsets.push(length);
      const part = cat([enc.encode(`${i} 0 obj\n`), objects[i], enc.encode('\nendobj\n')]);
      parts.push(part);
      length += part.length;
    }
    parts.push(
      enc.encode(
        `xref\n0 ${objects.length}\n0000000000 65535 f \n` +
          offsets
            .slice(1)
            .map((o) => String(o).padStart(10, '0') + ' 00000 n \n')
            .join('') +
          `trailer\n<< /Size ${objects.length} /Root ${catalog} 0 R >>\nstartxref\n${length}\n%%EOF`,
      ),
    );
    return cat(parts);
  },
};
