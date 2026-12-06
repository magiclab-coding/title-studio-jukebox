// --- Catálogos externos y procedencia de los medios ---
globalThis.StudioCatalog = (() => {
  const musicBrainz = 'https://musicbrainz.org';
  const commons = 'https://commons.wikimedia.org';
  const agent = 'TitleStudio/7.43 (https://github.com/magiclab-coding/title-studio-jukebox)';
  const id = (value) =>
    typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
  const text = (value) => (typeof value === 'string' ? value.trim().slice(0, 300) : '');
  const license = (value) =>
    typeof value === 'string' &&
    /^(?:cc-by(?:-sa)?-[1-4]\.0|cc-zero|cc0|pd|public domain)$/i.test(value);
  const safeUrl = (value, host) => {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && url.host === host && !url.username && !url.password)
        return url;
    } catch {
      // Las copias anteriores pueden no incluir ninguna URL.
    }
    return null;
  };
  function normalizeAudio(audio) {
    if (audio?.provider === 'Audius' && /^[a-zA-Z0-9]+$/.test(audio.trackId || '')) {
      const source = safeUrl(audio.source, 'audius.co');
      if (!source) return undefined;
      return {
        provider: 'Audius',
        trackId: audio.trackId,
        url: 'https://api.audius.co/v1/tracks/' + audio.trackId + '/stream?preview=true',
        source: source.href,
        licenseName: 'Muestra oficial',
      };
    }
    const url = safeUrl(audio?.url, 'upload.wikimedia.org');
    const source = safeUrl(audio?.source, 'commons.wikimedia.org');
    if (
      !url?.pathname.startsWith('/wikipedia/commons/') ||
      !source?.pathname.startsWith('/wiki/File:') ||
      !license(audio.license)
    )
      return undefined;
    return {
      url: url.href,
      source: source.href,
      license: audio.license,
      licenseName: text(audio.licenseName) || audio.license,
      licenseUrl: safeUrl(audio.licenseUrl, 'creativecommons.org')?.href,
      credit: text(audio.credit),
    };
  }
  const discogsId = (value) => /^discogs:[1-9]\d{0,11}$/.test(value || '');
  const discogsCover = (value) => safeUrl(value, 'i.discogs.com')?.href || '';
  function normalize(record) {
    if (discogsId(record?.releaseId))
      return { releaseId: record.releaseId, image: discogsCover(record.image), audioChecked: true };
    if (!id(record?.releaseId)) return undefined;
    const catalog = { releaseId: record.releaseId, front: record.front === true };
    if (record.audioChecked) catalog.audioChecked = true;
    for (const side of ['a', 'b']) {
      const take = record[side];
      if (id(take?.id)) {
        catalog[side] = {
          id: take.id,
          title: text(take.title),
          artist: text(take.artist),
          audio: normalizeAudio(take.audio),
        };
      }
    }
    return catalog;
  }
  const cover = (catalog) =>
    discogsId(catalog?.releaseId)
      ? discogsCover(catalog.image)
      : catalog?.front && id(catalog.releaseId)
        ? 'https://coverartarchive.org/release/' + catalog.releaseId + '/front-250'
        : '';
  const releaseLink = (catalog) =>
    discogsId(catalog?.releaseId)
      ? 'https://www.discogs.com/release/' + catalog.releaseId.slice(8)
      : id(catalog?.releaseId)
        ? musicBrainz + '/release/' + catalog.releaseId
        : '';
  function resultCover(result) {
    return cover({ releaseId: result.id, front: result.front !== false, image: result.image });
  }
  async function discogsRequest(endpoint, path, params) {
    const base = new URL(endpoint);
    if (base.protocol !== 'https:' || base.username || base.password)
      throw Error('Configura una dirección HTTPS para Discogs');
    return json(base.href.replace(/\/+$/, '') + path, params, { Accept: 'application/json' });
  }
  async function searchDiscogs(endpoint, input, sevenOnly) {
    const data = await discogsRequest(endpoint, '/search', {
      q: text(input),
      seven: sevenOnly ? '1' : '0',
    });
    return (data.results || [])
      .filter(
        (row) =>
          discogsId('discogs:' + row.id) &&
          (!sevenOnly || (row.format?.includes('Vinyl') && row.format.includes('7"'))),
      )
      .map((row) => ({
        id: 'discogs:' + row.id,
        title: text(row.title),
        image: discogsCover(row.cover_image || row.thumb),
        format: (row.format || []).slice(0, 3).join(' · '),
        date: text(row.year),
        country: text(row.country),
        reference: text(row.catno),
      }));
  }
  async function discogsEdition(endpoint, releaseId, image) {
    if (!discogsId(releaseId)) throw Error('Edición no válida');
    const data = await discogsRequest(endpoint, '/releases/' + releaseId.slice(8), {});
    const artists = (items) =>
      (items || []).map((item) => text(item.name).replace(/ \(\d+\)$/, '')).join(' / ');
    const artist = artists(data.artists);
    return {
      id: releaseId,
      artist,
      image: discogsCover(data.images?.[0]?.uri) || image,
      label: text(data.labels?.[0]?.name),
      year: data.year ? String(data.year) : '',
      tracks: (data.tracklist || [])
        .filter((track) => track.type_ === 'track' && text(track.title))
        .map((track, i) => ({
          key: String(i),
          title: text(track.title),
          position: text(track.position),
          artist: artists(track.artists) || artist,
          medium: 1,
        })),
    };
  }
  function mediaFor(record, side) {
    const take = record.catalog?.[side];
    if (
      take?.title === text(record[side]) &&
      take.artist === text(record[side === 'a' ? 'artist' : 'artistB'] || record.artist)
    )
      return take.audio;
    return undefined;
  }
  async function json(base, params, headers) {
    const url = new URL(base);
    url.search = new URLSearchParams(params);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(url.href, {
        headers,
        signal: controller.signal,
        credentials: 'omit',
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }
  // MusicBrainz exige espaciar las llamadas, también entre búsqueda y ficha.
  let queue = Promise.resolve();
  let nextCall = 0;
  function request(path, params, active = () => true) {
    const result = queue.then(async () => {
      const delay = nextCall - Date.now();
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      if (!active()) return null;
      nextCall = Date.now() + 1100;
      return json(
        musicBrainz + '/ws/2/' + path,
        { ...params, fmt: 'json' },
        { Accept: 'application/json' },
      );
    });
    queue = result.catch(() => {});
    return result;
  }
  const credit = (item) =>
    text(
      item?.['artist-credit']
        ?.map((part) => (part.name || part.artist?.name || '') + (part.joinphrase || ''))
        .join(''),
    );
  const quote = (value) => '"' + text(value).replace(/[\\"]/g, '\\$&') + '"';
  const searchGenres = [
    'soul',
    'northern soul',
    'rock and roll',
    'rock',
    'pop',
    'funk',
    'disco',
    'jazz',
    'blues',
    'reggae',
    'punk',
    'country',
    'gospel',
    'salsa',
    'flamenco',
    'hip hop',
  ];
  const searchWords = (value) =>
    text(value)
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) || [];
  function spellingDistance(a, b) {
    const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    rows[0] = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        rows[i][j] = Math.min(
          rows[i - 1][j] + 1,
          rows[i][j - 1] + 1,
          rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]),
        );
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
          rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
    return rows[a.length][b.length];
  }
  function genreCorrection(input) {
    const normalized = searchWords(input).join(' ');
    const match = normalized.match(/(?:^|\bgenero (?:de )?)([\p{L}]{3,}) de (?:19|20)\d{2}$/u);
    if (!match || searchGenres.includes(match[1])) return '';
    const candidates = searchGenres.filter((genre) => spellingDistance(match[1], genre) === 1);
    return candidates.length === 1 ? normalized.replace(match[1], candidates[0]) : '';
  }
  async function suggest(input, active = () => true, onUpdate = () => {}) {
    const genre = genreCorrection(input);
    if (genre) return [{ value: genre, label: genre, distance: 1 }];
    const intent = interpretSearch(input);
    const tokens = searchWords(intent.label || intent.remaining);
    if (
      !tokens.length ||
      tokens.length > 6 ||
      !tokens.some((token) => token.length >= 3) ||
      /^[\p{L}]+[- ]?\d+$/u.test(text(input))
    )
      return [];
    const indexes = intent.label
      ? [['label', 'labels', 'label', 'name']]
      : [
          ['artist', 'artists', 'artist', 'name'],
          ['recording', 'recordings', 'recording', 'title'],
          ['label', 'labels', 'label', 'name'],
        ];
    const candidates = new Map();
    for (const [index, list, field, key] of indexes) {
      if (!active()) return [];
      const query = tokens
        .map((token) =>
          token.length < 3
            ? field + ':' + token
            : '(' +
              field +
              ':' +
              token +
              '* OR ' +
              field +
              ':' +
              token +
              (token.length >= 4 ? '~2' : '~1') +
              ')',
        )
        .join(' AND ');
      const response = await request(index, { query, limit: '15' }, active).catch(() => null);
      for (const row of response?.[list] || []) {
        const label = text(row[key]);
        const words = searchWords(label);
        let best;
        // A short query can match part of a name, including a surname or several prefixes.
        for (let start = 0; start + tokens.length <= words.length; start++) {
          const matched = words.slice(start, start + tokens.length);
          const distances = tokens.map((token, i) =>
            matched[i].startsWith(token) ? 0 : spellingDistance(token, matched[i]),
          );
          if (distances.some((distance, i) => distance > (tokens[i].length >= 5 ? 2 : 1))) continue;
          const distance = distances.reduce((sum, item) => sum + item, 0);
          if (!best || distance < best.distance) best = { distance, matched, distances };
        }
        if (!best) continue;
        const fragment = intent.label || intent.remaining;
        const normalized = text(input).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
        const replace = (value) =>
          intent.description === intent.remaining
            ? value
            : normalized.replace(fragment, () => value);
        const value = replace(label);
        const spelling =
          words.length === tokens.length
            ? label
            : tokens.map((token, i) => (best.distances[i] ? best.matched[i] : token)).join(' ');
        const previous = candidates.get(value.toLowerCase());
        if (!previous || best.distance < previous.distance)
          candidates.set(value.toLowerCase(), {
            value,
            label,
            distance: best.distance,
            correction: replace(spelling),
          });
      }
      if (active()) onUpdate(ranked());
    }
    function ranked() {
      return [...candidates.values()].sort((a, b) => a.distance - b.distance).slice(0, 8);
    }
    return ranked();
  }
  function interpretSearch(input) {
    let words = text(input).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const compilation = /\b(?:grandes|gramdws|greatest|best of)\s*(?:hits|exitos)?\b/.exec(
      words,
    )?.[0];
    if (compilation) words = words.replace(compilation, '');
    const years = words.match(/\b(?:19|20)\d{2}\b/g) || [];
    const decade = words.match(
      /\b(?:(principios|mediados|finales)\s+de\s+)?(?:los|anos|decada de)\s+([5-9]0)\b/,
    );
    let date = years[0] ? years[0] + '*' : '';
    let period = years[0] || '';
    if (years.length >= 2 && years[0] <= years[1]) {
      date = '[' + years[0] + ' TO ' + years[1] + '-12-31]';
      period = years[0] + '–' + years[1];
    } else if (decade) {
      const start = 1900 + Number(decade[2]);
      const range = { principios: [0, 3], mediados: [3, 6], finales: [7, 9] }[decade[1]] || [0, 9];
      period = start + range[0] + '–' + (start + range[1]);
      date = '[' + (start + range[0]) + ' TO ' + (start + range[1]) + '-12-31]';
    }
    words = words.replace(decade?.[0] || /$^/, '').replace(/\b(?:19|20)\d{2}\b/g, '');
    const label = words
      .match(/\b(?:sello|distribuidora|discografica|preferiblemente)\s+(?:de\s+)?(.+)$/)?.[1]
      ?.trim();
    if (label)
      words = words.replace(/\b(?:sello|distribuidora|discografica|preferiblemente)\s+.+$/, '');
    const genre = searchGenres.find(
      (name) =>
        new RegExp('\\b' + name + '\\b').test(words) &&
        (date || words.trim() === name || /\b(?:genero|disc.s|vinilos|sencillos)\b/.test(words)),
    );
    if (genre) words = words.replace(new RegExp('\\b' + genre + '\\b'), '');
    if (genre || date || label || compilation)
      words = words.replace(
        /\b(?:disc.s|vinilos|sencillos|canciones|genero|de|del|entre|y|en)\b/g,
        '',
      );
    const remaining = words.replace(/^[\s,.:;]+|[\s,.:;]+$/g, '').replace(/\s+/g, ' ');
    return {
      remaining,
      genre,
      date,
      label,
      compilation,
      description: [genre, period, label, compilation && 'grandes éxitos', remaining]
        .filter(Boolean)
        .join(' · '),
    };
  }
  async function contextualSearch(input, sevenOnly, active = () => true, literal = false) {
    const intent = interpretSearch(input);
    const results = new Map();
    const fields = ['release', 'artist', 'label', 'catno', 'tag'];
    const filters = [
      intent.date && 'date:' + intent.date,
      intent.genre && 'tag:' + quote(intent.genre),
      intent.compilation &&
        '(release:"greatest hits" OR release:"grandes exitos" OR release:"best of" OR secondarytype:compilation)',
    ].filter(Boolean);
    const raw =
      intent.description === intent.remaining
        ? text(input).replace(/\s+/g, ' ').toLowerCase()
        : intent.remaining;
    const format = sevenOnly ? ['format:' + quote('7" Vinyl')] : [];
    async function collect(kind, clauses) {
      if (!active()) return;
      const response = await request(
        kind,
        { query: [...clauses, ...format].join(' AND '), limit: '20' },
        active,
      );
      if (!response || !active()) return;
      const releases =
        kind === 'release'
          ? response.releases || []
          : (response.recordings || []).flatMap((recording) => recording.releases || []);
      for (const release of releases) {
        const row = summary(release);
        if (
          id(row.id) &&
          (!sevenOnly || row.format.split(' · ').includes('7" Vinyl')) &&
          (!intent.date ||
            (intent.date.endsWith('*')
              ? row.date.startsWith(intent.date.slice(0, -1))
              : row.date.slice(0, 4) >= intent.date.slice(1, 5) &&
                row.date.slice(0, 4) <= intent.date.slice(9, 13)))
        )
          results.set(row.id, row);
      }
    }
    const label = intent.label ? ['label:' + quote(intent.label)] : [];
    const exact = raw
      ? ['(' + fields.map((field) => field + ':' + quote(raw)).join(' OR ') + ')']
      : [];
    if (![...filters, ...label, ...exact].length) return { results: [], description: '' };
    await collect('release', [...filters, ...label, ...exact]);
    if (raw && !intent.label && !intent.compilation)
      await collect('recording', [...filters, 'recording:' + quote(raw)]);
    if (!literal && raw && results.size < 5) {
      const tokens =
        raw
          .toLowerCase()
          .match(/[\p{L}\p{N}]+/gu)
          ?.slice(0, 12) || [];
      const fuzzy = tokens.map(
        (token) =>
          '(' +
          fields
            .slice(0, 3)
            .map((field) => field + ':' + token + (token.length >= 4 ? '~1' : ''))
            .join(' OR ') +
          ')',
      );
      if (fuzzy.length) await collect('release', [...filters, ...label, ...fuzzy]);
      if (fuzzy.length && !intent.label && !intent.compilation && results.size < 5)
        await collect('recording', [
          ...filters,
          ...tokens.map((token) => 'recording:' + token + (token.length >= 4 ? '~1' : '')),
        ]);
    }
    return { results: [...results.values()].slice(0, 20), description: intent.description };
  }
  function summary(release, artist = '') {
    return {
      id: release.id,
      title: text(release.title),
      artist: credit(release) || artist,
      date: text(release.date),
      country: text(release.country),
      format: text(
        release.media
          ?.map((medium) => medium.format)
          .filter(Boolean)
          .join(' · '),
      ),
      reference: text(
        release['label-info']
          ?.map((entry) => entry['catalog-number'])
          .filter(Boolean)
          .join(' · '),
      ),
    };
  }
  async function search(title, artist, kind, sevenOnly = true, active) {
    const terms = [];
    if (text(title))
      terms.push(
        kind === 'recording'
          ? 'recording:' + quote(title)
          : '(release:' + quote(title) + ' OR catno:' + quote(title) + ')',
      );
    if (text(artist)) terms.push('artist:' + quote(artist));
    if (!terms.length) return [];
    if (sevenOnly) terms.push('format:' + quote('7" Vinyl'));
    const result = await request(
      kind === 'recording' ? 'recording' : 'release',
      {
        query: terms.join(' AND '),
        limit: '15',
      },
      active,
    );
    if (!result) return [];
    const releases =
      kind === 'recording'
        ? (result.recordings || []).flatMap((recording) =>
            (recording.releases || []).map((release) => summary(release, credit(recording))),
          )
        : (result.releases || []).map((release) => summary(release));
    const unique = new Map();
    for (const release of releases)
      if (id(release.id) && (!sevenOnly || release.format.split(' · ').includes('7" Vinyl')))
        unique.set(release.id, release);
    return [...unique.values()].slice(0, 20);
  }
  async function edition(releaseId, active) {
    if (!id(releaseId)) throw Error('Edición no válida');
    const release = await request(
      'release/' + releaseId,
      {
        inc: 'recordings+artist-credits+labels+isrcs',
      },
      active,
    );
    if (!release) return null;
    const artist = credit(release);
    const tracks = (release.media || [])
      .flatMap((medium, mediumIndex) =>
        (medium.tracks || []).map((track, trackIndex) => ({
          key: mediumIndex + ':' + trackIndex,
          id: id(track.recording?.id) ? track.recording.id : '',
          isrcs: track.recording?.isrcs || [],
          position: text(track.number) || String(trackIndex + 1),
          title: text(track.title || track.recording?.title),
          artist: credit(track) || credit(track.recording) || artist,
          medium: mediumIndex + 1,
        })),
      )
      .filter((track) => track.title);
    return {
      ...summary(release),
      front: release['cover-art-archive']?.front === true,
      label: text(release['label-info']?.[0]?.label?.name),
      year: /^\d{4}/.exec(release.date || '')?.[0] || '',
      tracks,
    };
  }
  async function openAudio(ids, active) {
    const requested = [...new Set(ids.filter(id))];
    if (!requested.length || !active()) return {};
    // P4404 enlaza una grabación concreta de MusicBrainz, no solo el título de la obra.
    const query = `SELECT DISTINCT ?mbid ?file WHERE {
      VALUES ?mbid { ${requested.map(quote).join(' ')} }
      ?recording wdt:P4404 ?mbid ; wdt:P51 ?file .
    } LIMIT 20`;
    const response = await json(
      'https://query.wikidata.org/sparql',
      { query, format: 'json' },
      { Accept: 'application/sparql-results+json' },
    );
    const matches = [];
    for (const binding of response.results?.bindings || []) {
      const recording = binding.mbid?.value;
      if (!requested.includes(recording)) continue;
      try {
        const file = new URL(binding.file?.value);
        const prefix = '/wiki/Special:FilePath/';
        if (file.hostname !== 'commons.wikimedia.org' || !file.pathname.startsWith(prefix))
          continue;
        const title =
          'File:' + decodeURIComponent(file.pathname.slice(prefix.length)).replace(/_/g, ' ');
        if (!/[|\u0000-\u001f]/.test(title)) matches.push({ recording, title });
      } catch {
        // Una referencia incompleta no es un archivo reproducible.
      }
    }
    if (!matches.length || !active()) return {};
    const metadata = await json(
      commons + '/w/api.php',
      {
        action: 'query',
        titles: [...new Set(matches.map((match) => match.title))].join('|'),
        prop: 'imageinfo',
        iiprop: 'url|mime|mediatype|extmetadata',
        redirects: '1',
        formatversion: '2',
        format: 'json',
        origin: '*',
      },
      { 'Api-User-Agent': agent },
    );
    const pages = new Map((metadata.query?.pages || []).map((page) => [page.title, page]));
    const aliases = new Map(
      [...(metadata.query?.normalized || []), ...(metadata.query?.redirects || [])].map(
        ({ from, to }) => [from, to],
      ),
    );
    const playable = {};
    for (const { recording, title } of matches) {
      if (playable[recording]) continue;
      const normalized = aliases.get(title) || title;
      const info = pages.get(aliases.get(normalized) || normalized)?.imageinfo?.[0];
      if (!info || (info.mediatype !== 'AUDIO' && !info.mime?.startsWith('audio/'))) continue;
      const meta = info.extmetadata;
      const audio = normalizeAudio({
        url: info.url,
        source: info.descriptionurl,
        license: meta?.License?.value,
        licenseName: meta?.LicenseShortName?.value,
        licenseUrl: meta?.LicenseUrl?.value,
        credit: (meta?.Attribution?.value || meta?.Artist?.value || '')
          .replace(/<[^>]*>/g, '')
          .trim(),
      });
      if (audio) playable[recording] = audio;
    }
    return playable;
  }
  async function audioForTracks(tracks, active = () => true) {
    const selected = tracks.filter(Boolean);
    let audio;
    try {
      audio = await openAudio(
        selected.map((track) => track.id),
        active,
      );
    } catch (error) {
      if (!selected.some((track) => track.isrcs?.length)) throw error;
      audio = {};
    }
    for (const track of selected) {
      if (audio[track.id]) continue;
      for (const isrc of track.isrcs || []) {
        if (!active()) return audio;
        if (!/^[A-Z]{2}[A-Z0-9]{3}[0-9]{7}$/i.test(isrc)) continue;
        const response = await json('https://api.audius.co/v1/tracks', {
          isrc,
          app_name: 'TitleStudio',
        }).catch(() => null);
        const candidate = response?.data?.find(
          (item) => item.isrc?.toUpperCase() === isrc.toUpperCase() && item.preview_cid,
        );
        if (!candidate) continue;
        const preview = normalizeAudio({
          provider: 'Audius',
          trackId: candidate.id,
          source: 'https://audius.co' + candidate.permalink,
        });
        if (preview) {
          audio[track.id] = preview;
          break;
        }
      }
    }
    return audio;
  }
  const comparable = (value) => text(value).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
  function matchSides(record, release) {
    const sides = {};
    for (const side of ['a', 'b']) {
      if (!text(record[side])) continue;
      const artist = side === 'b' ? record.artistB || record.artist : record.artist;
      if (!text(artist)) return null;
      const matches = release.tracks.filter(
        (track) =>
          comparable(track.title) === comparable(record[side]) &&
          comparable(track.artist) === comparable(artist),
      );
      if (matches.length !== 1 || !matches[0].id) return null;
      sides[side] = matches[0];
    }
    return Object.keys(sides).length && (!sides.a || sides.a.key !== sides.b?.key) ? sides : null;
  }
  return {
    normalize,
    cover,
    resultCover,
    searchDiscogs,
    discogsEdition,
    releaseLink,
    mediaFor,
    search,
    contextualSearch,
    suggest,
    interpretSearch,
    edition,
    openAudio,
    audioForTracks,
    matchSides,
  };
})();
