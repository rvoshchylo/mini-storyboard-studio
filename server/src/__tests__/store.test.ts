import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { JsonStore } from '../infra/store';
import { makeShot } from './helpers';

let dir: string;
let file: string;

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'storyboard-'));
  file = path.join(dir, 'nested', 'db.json');
});
afterEach(() => fs.rm(dir, { recursive: true }));

it('no file yet → empty board; saved state survives a reopen', async () => {
  const store = await JsonStore.open(file);
  expect(store.data.shots).toEqual([]);
  store.data.shots = [makeShot(1)];
  await store.save();
  expect((await JsonStore.open(file)).data.shots).toEqual([makeShot(1)]);
});

it('parallel saves end with the latest state', async () => {
  const store = await JsonStore.open(file);
  const saves = Array.from({ length: 20 }, (_, i) => {
    store.data.seq = i + 1;
    return store.save();
  });
  await Promise.all(saves);
  expect((await JsonStore.open(file)).data.seq).toBe(20);
});

it('a corrupt file is backed up, not overwritten', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  await fs.mkdir(path.dirname(file));
  await fs.writeFile(file, '{"shots": [');
  expect((await JsonStore.open(file)).data.shots).toEqual([]);
  const [backup] = await fs.readdir(path.dirname(file));
  expect(backup).toMatch(/^db\.json\.corrupt-/);
});
