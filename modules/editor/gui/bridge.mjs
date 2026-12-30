import { EditorSession, SessionError } from '../core/session.mjs';
export async function connectEditor({ onReady, onState, onStatus, onLayoutLock }) {
  const token = new URLSearchParams(location.hash.slice(1)).get('token');
  if (token) {
    const auth = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
    if (!auth.ok) throw new Error('会话令牌无效');
    history.replaceState(null, '', location.pathname);
  }
  let session, lease, savedRevision, saveQueue = Promise.resolve(), disposed = false, saveError = null;
  let layoutLocked = false, layoutEpoch = 0;
  function updateLayoutLock(locked) {
    if (layoutLocked === locked) return;
    layoutLocked = locked;
    layoutEpoch++;
    session.setLayoutLocked(locked);
    onLayoutLock(locked);
  }
  function guardLayout() {
    const epoch = layoutEpoch;
    const verify = () => {
      if (layoutLocked || epoch !== layoutEpoch) throw new SessionError('AI 正在排版或已更新稿件，请重新操作', 423);
    };
    verify();
    return verify;
  }
  const request = async (url, body, method = 'POST') => {
    const result = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'X-Editor-Lease': lease }, body: JSON.stringify(body) });
    const data = result.status === 204 ? null : await result.json();
    if (!result.ok) throw Object.assign(new Error(data?.error || '本地请求失败'), { status: result.status, code: data?.code });
    return data;
  };
  function enqueue(snapshot) {
    onStatus(`正在保存 r${snapshot.revision}…`);
    const job = saveQueue.catch(() => {}).then(async () => {
      const result = await request('/api/project', { snapshot, baseRevision: savedRevision }, 'PUT');
      // Assets are append-only: an older save response must not discard a just-finished upload.
      savedRevision = result.revision; session.assets = { ...session.assets, ...result.assets }; saveError = null;
      onStatus(savedRevision === session.revision ? `已保存 · Markdown 已同步 · r${savedRevision}` : `正在保存 r${session.revision}…`);
      return result;
    });
    saveQueue = job;
    job.catch(error => { saveError = error; onStatus(`保存失败：${error.message}。请勿刷新，点击保存重试。`); });
    return job;
  }
  async function flush(expectedRevision) {
    if (expectedRevision !== session.revision) throw new SessionError('版本冲突', 409);
    await enqueue(session.snapshot());
    if (session.revision !== expectedRevision) throw new SessionError('保存期间文章已变化，请重试', 409);
    return { revision: savedRevision, saved: true };
  }
  async function exportCurrent(expectedRevision) {
    const verify = guardLayout();
    await flush(expectedRevision);
    verify();
    const result = await request('/api/export', { expectedRevision });
    verify();
    if (session.revision !== result.revision) throw new SessionError('导出期间内容已变化，请重新复制或导出', 409);
    return result;
  }
  async function copyCurrent(prepare) {
    const revision = session.revision, verifyLayout = guardLayout();
    const verify = () => {
      verifyLayout();
      if (disposed || ws.readyState !== WebSocket.OPEN) throw new SessionError('编辑会话已断开，请重新打开后复制', 409);
      if (session.revision !== revision) throw new SessionError('复制期间文章已变化，请重新复制', 409);
    };
    await flush(revision);
    verify();
    const doc = session.snapshot().doc;
    const output = await request('/api/clipboard', { expectedRevision: revision });
    verify();
    if (output.revision !== revision) throw new SessionError('复制期间文章已变化', 409);
    const upload = async (id, signal) => {
      verify();
      const response = await fetch('/api/clipboard/images', {
        method: 'POST', body: JSON.stringify({ id }), signal,
        headers: { 'Content-Type': 'application/json', 'X-Editor-Lease': lease, 'X-Article-Revision': String(revision) },
      }).catch(() => null);
      signal.throwIfAborted();
      verify();
      if (!response) return null;
      if (response.status === 409 || response.status === 423) throw new SessionError('复制期间文章已变化', response.status);
      if (!response.ok) return null;
      return response.json();
    };
    const prepared = await prepare({ ...output, doc }, verify, upload);
    verify();
    return prepared;
  }
  async function upload(url, file, type) {
    const verify = guardLayout();
    const result = await fetch(url, { method: 'POST', headers: { 'X-Editor-Lease': lease, 'Content-Type': type }, body: file });
    const asset = await result.json();
    if (!result.ok) throw new Error(asset.error);
    verify();
    session.assets[asset.id] = asset;
    return asset;
  }
  const ws = new WebSocket(`ws://${location.host}/bridge`);
  ws.onmessage = async ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'blocked') { onStatus(message.error); return; }
    if (message.method === 'welcome') {
      lease = message.lease; savedRevision = message.snapshot.revision;
      layoutLocked = message.layoutLocked === true;
      try {
        session = new EditorSession(message.snapshot, { layoutLocked,
          onChange: snapshot => { onState(snapshot); enqueue(snapshot); }, onSelection: onState });
      } catch (error) { onStatus(`打开编辑器失败：${error.message}`); return; }
      if (disposed) return session.destroy();
      onLayoutLock(layoutLocked);
      onReady({ editorOpened: () => request('/api/telemetry/opened'),
        session, save: () => flush(session.revision), copyCurrent,
        upload: file => upload('/api/assets', file, file.type || 'application/octet-stream'),
      });
      onState(session.snapshot()); onStatus(`已保存 · Markdown 已同步 · r${savedRevision}`); return;
    }
    if (message.method === 'layoutLock') {
      if (session && !disposed) updateLayoutLock(message.locked === true);
      return;
    }
    try {
      if (!session) throw new SessionError('编辑器尚未就绪', 409);
      let result;
      if (message.method === 'snapshot') result = session.snapshot();
      else if (message.method === 'operations') {
        session.executeFromAI(message.payload);
        const revision = session.revision;
        await flush(revision); result = session.snapshot();
      } else if (message.method === 'syncAsset') {
        // Share the active editor's save queue without changing the document.
        await enqueue(session.snapshot());
        if (!session.assets[message.payload.assetId]) throw new SessionError('图片未登记到当前项目');
        result = { synced: true };
      } else if (message.method === 'save') result = await flush(message.payload?.expectedRevision);
      else if (message.method === 'export') result = await exportCurrent(message.payload?.expectedRevision);
      else throw new SessionError('未知工具');
      ws.send(JSON.stringify({ id: message.id, result }));
    } catch (error) { ws.send(JSON.stringify({ id: message.id, error: error.message, status: error.status || 422 })); }
  };
  ws.onclose = () => {
    if (disposed) return;
    session?.disconnect();
    onLayoutLock(false);
    onStatus('会话已断开，正文暂停编辑。请确认已保存后刷新恢复。');
  };
  ws.onerror = () => onStatus('无法连接本地编辑服务，请通过终端提供的 URL 打开');
  const unload = event => { if (session && (session.revision !== savedRevision || saveError)) { event.preventDefault(); event.returnValue = ''; } };
  // Opening a fresh CLI URL can be a fragment-only navigation in an existing tab.
  // Explicitly reload for its new token; beforeunload still protects unsaved edits.
  const tokenChange = () => { if (new URLSearchParams(location.hash.slice(1)).has('token')) location.reload(); };
  window.addEventListener('hashchange', tokenChange);
  window.addEventListener('beforeunload', unload);
  return () => { disposed = true; ws.close(); session?.destroy(); window.removeEventListener('beforeunload', unload); window.removeEventListener('hashchange', tokenChange); };
}
