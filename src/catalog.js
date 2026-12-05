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
  function normalize(record) {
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
    catalog?.front && id(catalog.releaseId)
      ? 'https://coverartarchive.org/release/' + catalog.releaseId + '/front-250'
      : '';
  const releaseLink = (catalog) =>
    id(catalog?.releaseId) ? musicBrainz + '/release/' + catalog.releaseId : '';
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
  function request(path, params) {
    const result = queue.then(async () => {
      const delay = nextCall - Date.now();
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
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
  async function search(title, artist, kind, sevenOnly = true) {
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
    const result = await request(kind === 'recording' ? 'recording' : 'release', {
      query: terms.join(' AND '),
      limit: '15',
    });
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
  async function edition(releaseId) {
    if (!id(releaseId)) throw Error('Edición no válida');
    const release = await request('release/' + releaseId, {
      inc: 'recordings+artist-credits+labels+isrcs',
    });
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
  async function openAudio(ids) {
    const requested = [...new Set(ids.filter(id))];
    if (!requested.length) return {};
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
    if (!matches.length) return {};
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
  async function audioForTracks(tracks) {
    const selected = tracks.filter(Boolean);
    let audio;
    try {
      audio = await openAudio(selected.map((track) => track.id));
    } catch (error) {
      if (!selected.some((track) => track.isrcs?.length)) throw error;
      audio = {};
    }
    for (const track of selected) {
      if (audio[track.id]) continue;
      for (const isrc of track.isrcs || []) {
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
    releaseLink,
    mediaFor,
    search,
    edition,
    openAudio,
    audioForTracks,
    matchSides,
  };
})();
