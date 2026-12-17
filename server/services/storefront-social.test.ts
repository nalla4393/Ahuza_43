import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';

test('owner can publish, clear and validate storefront social links', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ahuza-social-'));
  process.env.DATA_FILE = path.join(directory, 'db.json');
  process.env.OWNER_API_KEY = 'test-owner-key';
  const { api } = await import('../routes.js');
  const app = express();
  app.use(express.json());
  app.use('/api', api);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}/api`;
  const headers = { 'X-Owner-Key': 'test-owner-key', 'Content-Type': 'application/json' };
  const patch = (socialLinks: Record<string, string>) => fetch(`${base}/owner/content`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ socialLinks }),
  });

  try {
    assert.equal((await patch({ instagram: 'javascript:alert(1)' })).status, 400);
    assert.equal((await patch({ facebook: 'http://facebook.com/ahuza' })).status, 400);
    assert.equal((await patch({ mastodon: 'https://mastodon.social/@ahuza' })).status, 400);

    const saved = await patch({
      instagram: '@ahuza',
      facebook: 'https://www.facebook.com/ahuza',
      tiktok: '',
      youtube: 'ahuza',
      x: '',
    });
    assert.equal(saved.status, 200);
    const storefront = await (await fetch(`${base}/storefront`)).json() as { content: { socialLinks: Record<string, string> } };
    assert.equal(storefront.content.socialLinks.instagram, 'https://www.instagram.com/ahuza');
    assert.equal(storefront.content.socialLinks.youtube, 'https://www.youtube.com/@ahuza');
    assert.equal(storefront.content.socialLinks.facebook, 'https://www.facebook.com/ahuza');

    assert.equal((await patch({ instagram: '', facebook: '', tiktok: '', youtube: '', x: '' })).status, 200);
    const cleared = await (await fetch(`${base}/storefront`)).json() as { content: { socialLinks: Record<string, string> } };
    assert.ok(Object.values(cleared.content.socialLinks).every((url) => url === ''));
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await rm(directory, { recursive: true, force: true });
  }
});
