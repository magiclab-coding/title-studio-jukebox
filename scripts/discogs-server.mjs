import { createServer } from 'node:http';
import discogs from '../services/discogs/api/discogs.mjs';

const { DISCOGS_TOKEN, DISCOGS_ORIGIN, DISCOGS_PORT = '8788' } = process.env;
if (!DISCOGS_TOKEN || !DISCOGS_ORIGIN) {
  throw new Error('Configura DISCOGS_TOKEN y DISCOGS_ORIGIN.');
}

createServer(discogs).listen(Number(DISCOGS_PORT), '127.0.0.1');
