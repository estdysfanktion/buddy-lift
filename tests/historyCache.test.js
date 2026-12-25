import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import vm from 'node:vm';

// data.jsx is a classic browser script, so run it in a vm like the other tests.
const context = { window: {}, console };
vm.createContext(context);
vm.runInContext(fs.readFileSync(new URL('../public/src/data.jsx', import.meta.url), 'utf8'), context);
const { serializeHistoryCache, normalizeHistoryCache, HISTORY_CACHE_TTL_MS } = context.window;

const NOW = Date.UTC(2026, 11, 25);
const rows = [{ date: '2026-12-24', day: 3, exercise: 'Pullover', weight: 18, sets: [10, 9], volume: 342 }];
const saved = JSON.parse(JSON.stringify(serializeHistoryCache(rows, NOW)));

describe('history cache', () => {
  it('is fresh until the time limit, then still usable but stale', () => {
    expect(normalizeHistoryCache(saved, NOW + HISTORY_CACHE_TTL_MS - 1)).toEqual({ rows, fresh: true });
    expect(normalizeHistoryCache(saved, NOW + HISTORY_CACHE_TTL_MS)).toEqual({ rows, fresh: false });
  });

  it('treats a copy saved in the future as stale', () => {
    expect(normalizeHistoryCache(saved, NOW - 1000).fresh).toBe(false);
  });

  it('rejects copies that would break the screens', () => {
    const bad = [null, {}, { ...saved, v: 2 }, { ...saved, rows: [] }, { ...saved, rows: [null] },
      { ...saved, rows: [{ ...rows[0], date: null }] }, { ...saved, rows: [{ ...rows[0], day: 9 }] },
      { ...saved, rows: [{ ...rows[0], sets: null }] }];
    for (const raw of bad) expect(normalizeHistoryCache(raw, NOW)).toBeNull();
  });
});
