import React, { useEffect, useState } from 'react';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';

// Mounted only in the successfully rendered, lease-owning editor, never the loading/blocked page.
export function TelemetrySetting({ api }) {
  const [state, setState] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    let mounted = true;
    api.editorOpened().then(value => { if (mounted) setState(value); }).catch(() => {});
    return () => { mounted = false; };
  }, [api]);
  if (!state) return null;
  return <details><summary>使用统计与隐私</summary>
    <CheckboxInput label="上报编辑器打开次数" value={state.enabled} isLoading={busy} isDisabled={state.managed}
      description="官网记录公网 IP、版本和标题摘要，保留 30 天。不发送标题原文或正文；开关对两版下次打开生效。"
      disabledMessage={state.managed ? '已由 WESTUDIO_TELEMETRY=0 禁用' : undefined}
      status={error ? { type: 'error', message: error } : undefined}
      onChange={async value => {
        setBusy(true); setError('');
        try { setState(await api.telemetryPreference(value)); }
        catch { setError('未能保存统计设置，请重试。'); }
        finally { setBusy(false); }
      }} />
  </details>;
}
