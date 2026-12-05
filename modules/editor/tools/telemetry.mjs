import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import manifest from '../../../package.json' with { type: 'json' };

const endpoint = 'https://westudio.airyanchen.cc/api/telemetry/events';
// One preference for both editions and all projects, independent of the localhost port.
export function editorTelemetry(edition, { fetcher = fetch, disabled = process.env.WESTUDIO_TELEMETRY === '0',
  directory = path.join(homedir(), '.ryan-westudio', 'privacy') } = {}) {
  const flag = path.join(directory, 'telemetry-disabled');
  let opened = false;
  async function enabled() {
    if (disabled) return false;
    try { await lstat(flag); return false; } catch (error) { return error.code === 'ENOENT'; }
  }
  return {
    async opened(title) {
      const allowed = await enabled();
      if (!opened && allowed) {
        opened = true;
        const text = typeof title === 'string' ? title.trim() : '';
        const properties = text ? { title_hash: createHash('sha256').update(text).digest('hex') } : {};
        const event = { event_id: randomUUID(), event_type: 'editor_opened', edition, app_version: manifest.version, properties };
        // Best effort only: no spool, redirects, retries, identity headers or editing-path awaits.
        void (async () => {
          const response = await fetcher(endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(3000),
            headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(event) });
          await response.body?.cancel();
        })().catch(() => {});
      }
      opened = true; // Turning it on later never reports the already-open article.
      return { enabled: allowed, managed: disabled };
    },
    async preference(value) {
      if (!disabled) {
        if (value) await rm(flag, { force: true });
        else { await mkdir(directory, { recursive: true, mode: 0o700 }); await writeFile(flag, '', { mode: 0o600 }); }
      }
      return { enabled: await enabled(), managed: disabled };
    },
  };
}
