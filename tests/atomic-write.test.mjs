import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { atomicJSON } from '../modules/editor/core/store.mjs';

async function fixture(t, platform) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'westudio-atomic-'));
  const file = path.join(dir, 'project.json');
  await fs.writeFile(file, '{"revision":0}');
  const original = Object.getOwnPropertyDescriptor(process, 'platform');
  Object.defineProperty(process, 'platform', { ...original, value: platform });
  t.after(async () => {
    Object.defineProperty(process, 'platform', original);
    await fs.rm(dir, { recursive: true, force: true });
  });
  return { dir, file };
}

for (const platform of ['win32', 'linux']) {
  test(`atomic save: ${platform} directory flush policy`, async t => {
    const { dir, file } = await fixture(t, platform);
    const denied = Object.assign(new Error('directory fsync denied'), { code: 'EPERM' });
    const open = fs.open;
    const directorySync = t.mock.fn(async () => { throw denied; });
    t.mock.method(fs, 'open', (target, ...args) => target === dir
      ? { sync: directorySync, close: async () => {} } : open(target, ...args));

    const saving = atomicJSON(file, { revision: 1 });
    if (platform === 'win32') await saving;
    else await assert.rejects(saving, denied);
    assert.equal(directorySync.mock.callCount(), platform === 'win32' ? 0 : 1);
    assert.deepEqual(JSON.parse(await fs.readFile(file, 'utf8')), { revision: 1 });
  });
}

for (const step of ['file sync', 'rename']) {
  test(`atomic save: Windows ${step} failure preserves previous file`, async t => {
    const { dir, file } = await fixture(t, 'win32');
    const denied = Object.assign(new Error(step), { code: 'EPERM' });
    const fail = async () => { throw denied; };
    if (step === 'rename') t.mock.method(fs, 'rename', fail);
    else {
      const open = fs.open;
      t.mock.method(fs, 'open', async (...args) => {
        const handle = await open(...args);
        t.mock.method(handle, 'sync', fail);
        return handle;
      });
    }
    await assert.rejects(atomicJSON(file, { revision: 1 }), denied);
    assert.deepEqual(JSON.parse(await fs.readFile(file, 'utf8')), { revision: 0 });
    assert.deepEqual(await fs.readdir(dir), ['project.json']);
  });
}
