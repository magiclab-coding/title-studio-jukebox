let allowance = 4;
let lastRequest = Date.now();
export default async function discogs(req, res) {
  const { DISCOGS_TOKEN, DISCOGS_ORIGIN } = process.env;
  if (!DISCOGS_TOKEN || !DISCOGS_ORIGIN) {
    res.writeHead(503).end();
    return;
  }
  if (req.headers.origin !== DISCOGS_ORIGIN || req.method !== 'GET') {
    res.writeHead(403).end();
    return;
  }
  res.setHeader('Access-Control-Allow-Origin', DISCOGS_ORIGIN);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
  const url = new URL(req.url, 'http://localhost');
  const path =
    url.pathname === '/api/discogs'
      ? url.searchParams.has('releaseId')
        ? '/releases/' + url.searchParams.get('releaseId')
        : '/search'
      : url.pathname;
  const release = /^\/releases\/[1-9]\d{0,11}$/.test(path);
  const search = path === '/search';
  const q = url.searchParams.get('q')?.trim() || '';
  if ((!search && !release) || (search && (q.length < 2 || q.length > 160))) {
    res.writeHead(400).end();
    return;
  }
  const now = Date.now();
  allowance = Math.min(4, allowance + (now - lastRequest) / 1500);
  lastRequest = now;
  if (allowance < 1) {
    res.writeHead(429, { 'Retry-After': '2' }).end();
    return;
  }
  allowance--;
  const upstream = new URL(search ? '/database/search' : path, 'https://api.discogs.com');
  if (search) {
    upstream.search = new URLSearchParams({ q, type: 'release', per_page: '24' });
    if (url.searchParams.get('seven') === '1') {
      upstream.searchParams.set('format', '7"');
    }
  }
  try {
    const response = await fetch(upstream, {
      headers: {
        Authorization: 'Discogs token=' + DISCOGS_TOKEN,
        'User-Agent':
          'TitleStudioJukebox/1.0 (+https://github.com/magiclab-coding/title-studio-jukebox)',
      },
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      res.writeHead(response.status === 429 ? 429 : 502).end();
      return;
    }
    const data = await response.json();
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
  } catch {
    res.writeHead(502).end();
  }
}
