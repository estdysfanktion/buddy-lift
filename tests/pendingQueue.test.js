// The 'bl_pending_sync' queue must keep every unsynced workout, including the
// single bare record that older versions of the app stored under that key.

import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/src/data.jsx'), 'utf8'), sandbox, { filename: 'data.jsx' });
const { parsePendingQueue, upsertPending } = sandbox.window;

const workout = (syncId, dayId = 1) => ({
  date: '2026-12-25', dayId, syncId,
  exercises: [{ exercise: 'Dips', weight: 0, rest: 90, sets: [10], ok: false }],
});

describe('pending workout queue', () => {
  it('loads the single record stored by older versions', () => {
    expect(parsePendingQueue(JSON.stringify(workout('aaaaaaaa')))).toEqual([workout('aaaaaaaa')]);
  });

  it('gives a record without a syncId the same id on every load', () => {
    const { syncId, ...old } = workout('x');
    const ids = [1, 2].map(() => parsePendingQueue(JSON.stringify(old))[0].syncId);
    expect(ids).toEqual(['legacy-2026-12-25-1', 'legacy-2026-12-25-1']);
  });

  it('returns an empty queue for missing or corrupt storage and drops unusable records', () => {
    expect(parsePendingQueue(null)).toEqual([]);
    expect(parsePendingQueue('{broken')).toEqual([]);
    const saved = [null, workout('bad-day1', 2), { ...workout('no-exers'), exercises: [] }, workout('aaaaaaaa')];
    expect(parsePendingQueue(JSON.stringify(saved)).map(p => p.syncId)).toEqual(['aaaaaaaa']);
  });

  it('adds a second workout without touching the first, and updates by syncId', () => {
    const both = upsertPending([workout('aaaaaaaa')], workout('bbbbbbbb', 3));
    expect(both.map(p => p.syncId)).toEqual(['aaaaaaaa', 'bbbbbbbb']);
    const updated = upsertPending(both, { ...workout('aaaaaaaa'), elapsed: 5 });
    expect(updated.map(p => [p.syncId, p.elapsed])).toEqual([['aaaaaaaa', 5], ['bbbbbbbb', undefined]]);
  });
});
