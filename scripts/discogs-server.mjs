import { createServer } from 'node:http';

const { DISCOGS_TOKEN, DISCOGS_ORIGIN, DISCOGS_PORT = '8788' } = process.env;
if (!DISCOGS_TOKEN || !DISCOGS_ORIGIN) {
  throw new Error('Configura DISCOGS_TOKEN y DISCOGS_ORIGIN.');
}

let allowance = 4;
let lastRequest = Date.now();
const server = createServer(async (req, res) => {
  if (req.headers.origin !== DISCOGS_ORIGIN || req.method !== 'GET') {
    res.writeHead(403).end();
    return;
  }
  res.setHeader('Access-Control-Allow-Origin', DISCOGS_ORIGIN);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
  const url = new URL(req.url, 'http://localhost');
  const release = /^\/releases\/[1-9]\d{0,11}$/.test(url.pathname);
  const search = url.pathname === '/search';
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
  const upstream = new URL(search ? '/database/search' : url.pathname, 'https://api.discogs.com');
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
});
server.listen(Number(DISCOGS_PORT), '127.0.0.1');
