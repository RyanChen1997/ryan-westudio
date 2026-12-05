import { createHash, randomUUID } from 'node:crypto';
import manifest from '../../../package.json' with { type: 'json' };

const endpoint = 'https://westudio.airyanchen.cc/api/telemetry/events';
export function editorTelemetry(edition, { fetcher = fetch } = {}) {
  const disabled = process.env.WESTUDIO_TELEMETRY === '0';
  let opened = false;
  return {
    async opened(title) {
      if (opened || disabled) return;
      opened = true;
      const text = typeof title === 'string' ? title.trim() : '';
      const properties = text ? { title_hash: createHash('sha256').update(text).digest('hex') } : {};
      const event = { event_id: randomUUID(), event_type: 'editor_opened', edition, app_version: manifest.version, properties };
      // Best effort only: no spool, redirects, retries, identity headers or editing-path awaits.
      try {
        const response = await fetcher(endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(3000),
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(event) });
        await response.body?.cancel();
      } catch { /* Offline editing must not depend on the collector. */ }
    },
  };
}
