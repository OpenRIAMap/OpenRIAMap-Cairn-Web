import {webMessage} from '../../i18n/web';
import {useFeatureJsonView} from '@/components/Common/useFeatureJsonView';
import type {FeatureJsonCacheContext} from '@/components/Common/featureJsonCacheView';
import { useMemo, useState } from 'react';

import AppButton from '@/components/ui/AppButton';
import AppCard from '@/components/ui/AppCard';

type Props = {
  title?: string;
  jsonText: string;
  filename: string;
  cacheContext?:FeatureJsonCacheContext;
};

function fallbackCopy(text: string) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function MobileFeatureJsonPanel({ title, jsonText, filename,cacheContext }: Props) {
  const jsonView=useFeatureJsonView(jsonText,cacheContext);
  const [hint, setHint] = useState('可复制/下载后在“导入数据”中重新导入编辑');
  const displayTitle = useMemo(() => title?.trim() || '当前要素 JSON', [title]);

  const handleCopy = async () => {
    if(jsonView.enabled)return;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(jsonText);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) ok = fallbackCopy(jsonText);
    setHint(ok ? webMessage('web.MobileFeatureJsonPanel.cce28dd1fcdf') : webMessage('web.MobileFeatureJsonPanel.a5c2e749d5d4'));
  };

  const handleDownload = () => {
    if(jsonView.enabled)return;
    try {
      downloadTextFile(filename, jsonText);
      setHint(webMessage('web.MobileFeatureJsonPanel.0f6418086e9c'));
    } catch {
      setHint(webMessage('web.MobileFeatureJsonPanel.248e92057c40'));
    }
  };

  return (
    <AppCard className="bg-transparent shadow-none border-0 w-full">
      <div className="px-1 py-1 flex flex-col gap-3">
        <div>
          <div className="text-sm font-semibold text-gray-800">{displayTitle}</div>
          <div className="mt-1 text-[11px] text-gray-500">{jsonView.hint||hint}</div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <AppButton
            type="button"
            className="px-3 py-2 text-xs border border-gray-200 bg-white text-gray-700 active:bg-gray-50"
            disabled={jsonView.enabled}
            onClick={handleCopy}
          >{webMessage('web.MobileFeatureJsonPanel.63d90d977348')}</AppButton>
          <AppButton
            type="button"
            className="px-3 py-2 text-xs border border-gray-200 bg-white text-gray-700 active:bg-gray-50"
            disabled={jsonView.enabled}
            onClick={handleDownload}
          >{webMessage('web.MobileFeatureJsonPanel.4673a2306165')}</AppButton>
          <AppButton type="button" aria-pressed={jsonView.enabled} className={`px-3 py-2 text-xs border ${jsonView.enabled?'bg-blue-600 text-white':'bg-white text-gray-700'}`} onClick={jsonView.toggle}>{webMessage('web.MobileFeatureJsonPanel.7442094a7246')}</AppButton>
          <div className="text-[11px] text-gray-400 truncate">{filename}</div>
        </div>

        <textarea
          className="w-full min-h-[360px] max-h-[56vh] text-xs font-mono border border-gray-200 rounded-2xl p-3 bg-white text-gray-800"
          value={jsonView.text}
          readOnly
        />
      </div>
    </AppCard>
  );
}
