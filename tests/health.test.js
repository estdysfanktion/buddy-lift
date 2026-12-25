import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const retrieve = vi.hoisted(() => vi.fn());
vi.mock('@notionhq/client', () => ({
  Client: class { databases = { retrieve }; },
}));

const { default: handler } = await import('../api/health.js');

async function get({ pin, query = {} }) {
  let body;
  const res = { setHeader() {}, status() { return this; }, json(b) { body = b; return this; } };
  await handler({ method: 'GET', headers: { 'x-app-pin': pin }, query }, res);
  return body;
}

beforeEach(() => {
  vi.stubEnv('APP_PIN', '1234');
  vi.stubEnv('NOTION_TOKEN', 'token');
  vi.stubEnv('NOTION_DATABASE_ID', 'db');
  retrieve.mockReset().mockResolvedValue({ properties: {} });
});
afterEach(() => vi.unstubAllEnvs());

describe('GET /api/health', () => {
  it('answers a PIN-only check without calling Notion', async () => {
    expect(await get({ pin: '1234', query: { pinOnly: '1' } })).toEqual({ pinOk: true });
    expect(retrieve).not.toHaveBeenCalled();
  });

  it('still rejects a wrong or missing PIN, and any PIN when none is configured', async () => {
    for (const pin of ['9999', undefined]) {
      expect((await get({ pin, query: { pinOnly: '1' } })).pinOk).toBe(false);
    }
    vi.stubEnv('APP_PIN', '');
    expect((await get({ pin: '', query: { pinOnly: '1' } })).pinOk).toBe(false);
  });

  it('still runs the full Notion check by default', async () => {
    expect((await get({ pin: '1234' })).missing).toContain('Name');
    expect(retrieve).toHaveBeenCalledOnce();
  });
});
