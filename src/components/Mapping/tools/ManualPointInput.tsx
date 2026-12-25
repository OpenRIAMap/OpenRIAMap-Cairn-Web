import {webMessage} from '../../../i18n/web';
import { useEffect, useMemo, useRef, useState } from 'react';

import { X } from 'lucide-react';

import { DraggablePanel } from '@/components/DraggablePanel/DraggablePanel';
import { parseStepNumber } from '@/components/Mapping/tools/GridSnapModeSwitch';
import AppButton from '@/components/ui/AppButton';

export interface ManualPointInputValue {
  x: number;
  y: number;
  z: number;
}

export interface ManualPointInputProps {
  /** 外层容器 className（用于并排布局等） */
  outerClassName?: string;

  /** 是否允许使用（例如 drawMode === 'none' 或当前不在绘制/编辑状态时禁用） */
  enabled?: boolean;

  /** 当前绘制模式：用于批量输入时决定是否仅录入第一个点 */
  activeMode?: 'none' | 'point' | 'polyline' | 'polygon' | string;

  /** 默认 y 值（与你项目里常见 -64/-63 的 JSON 高度保持一致） */
  defaultY?: number;

  /** 点击“完成”时回调（不清空输入，不关闭面板） */
  onSubmit: (v: ManualPointInputValue, token?: string) => boolean | void;
  onSubmitBatch?: (points: ManualPointInputValue[], token?: string) => boolean;
  getInputToken?: () => string;

  /** Reports the visible editor session so parent selectors can lock safely. */
  onOpenChange?: (open: boolean) => void;
}

const isValid = (n: number | null) => typeof n === 'number' && Number.isFinite(n);

export default function ManualPointInput({ enabled = true, activeMode = 'none', defaultY = -64, onSubmit, onSubmitBatch, getInputToken, outerClassName, onOpenChange }: ManualPointInputProps) {
  const [open, setOpen] = useState(false);
  const inputToken = useRef<string | undefined>();
  const [submissionError, setSubmissionError] = useState('');

  const [xRaw, setXRaw] = useState('');
  const [yRaw, setYRaw] = useState(String(defaultY));
  const [zRaw, setZRaw] = useState('');

  const [batchRaw, setBatchRaw] = useState('');

  const disabled = !enabled;

  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  useEffect(() => {
    onOpenChange?.(open && !disabled);
  }, [open, disabled, onOpenChange]);

  const title = useMemo(() => {
    if (disabled) return '手动输入：需先进入点/线/面绘制或编辑状态';
    return '手动输入：仅允许 0.1 步进（例如 10、10.1、-64、-64.3）';
  }, [disabled]);

  const submit = () => {
    if (disabled) return;

    const x = parseStepNumber(xRaw);
    const y = parseStepNumber(yRaw);
    const z = parseStepNumber(zRaw);

    if (!isValid(x) || !isValid(y) || !isValid(z)) {
      window.alert(webMessage('web.ManualPointInput.c9b1a51aa29e'));
      return;
    }

    const result = onSubmit({ x: x!, y: y!, z: z! }, inputToken.current);
    setSubmissionError(result === false ? webMessage('web.ManualPointInput.796e600de489') : '');
  };

  const parseBatch = (raw: string) => {
    const norm = String(raw ?? '')
      .replace(/；/g, ';')
      .replace(/\n+/g, ';')
      .replace(/\r+/g, ';');
    const parts = norm
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);

    const yDefault = parseStepNumber(yRaw);
    const yFallback = isValid(yDefault) ? (yDefault as number) : defaultY;

    const points: ManualPointInputValue[] = [];
    for (let i = 0; i < parts.length; i++) {
      const token = parts[i];
      // 支持 x,y,z 或 x,z；同时兼容中文逗号/空格分隔
      const nums = token
        .split(/[,，\s]+/)
        .map((t) => t.trim())
        .filter(Boolean);

      if (nums.length !== 2 && nums.length !== 3) {
        return { ok: false as const, error: `第 ${i + 1} 组坐标格式非法：需为 x,y,z 或 x,z（以 ; 分隔）。` };
      }

      const x = parseStepNumber(nums[0]);
      const y = nums.length === 3 ? parseStepNumber(nums[1]) : yFallback;
      const z = parseStepNumber(nums.length === 3 ? nums[2] : nums[1]);

      if (!isValid(x) || !isValid(y) || !isValid(z)) {
        return { ok: false as const, error: `第 ${i + 1} 组坐标非法：仅允许 0.1 步进的数值。` };
      }

      points.push({ x: x as number, y: y as number, z: z as number });
    }

    return { ok: true as const, points };
  };

  const submitBatch = () => {
    if (disabled) return;

    const r = parseBatch(batchRaw);
    if (!r.ok) {
      window.alert(r.error);
      return;
    }
    if (r.points.length === 0) return;

    // 点要素：仅录入第一个坐标；线/面：按顺序逐一录入
    if (String(activeMode) === 'point') {
      const result = onSubmit(r.points[0], inputToken.current);
      setSubmissionError(result === false ? webMessage('web.ManualPointInput.796e600de489') : '');
      return;
    }
    if (onSubmitBatch) setSubmissionError(onSubmitBatch(r.points, inputToken.current) ? '' : webMessage('web.ManualPointInput.796e600de489'));
    else r.points.forEach((p) => onSubmit(p, inputToken.current));
  };

  return (
    <div className={outerClassName ?? 'mb-2'} title={title}>
      <AppButton
        type="button"
        className={`w-full px-2 py-1 rounded text-sm border ${
          open ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        onClick={() => {
          if (disabled) return;
          if (!open) { inputToken.current = getInputToken?.(); setSubmissionError(''); }
          setOpen((v) => !v);
        }}
      >{webMessage('web.ManualPointInput.c6dd40c3fcc3')}</AppButton>

{open && (
  <DraggablePanel id="manual-point-input" inWorkspaceSidebar defaultPosition={{ x: 380, y: 120 }}>
    <div className="bg-white border rounded shadow-md w-80">
      <div className="flex items-center justify-between px-3 py-2 border-b">
        <div className="text-sm font-semibold">{webMessage('web.ManualPointInput.c6dd40c3fcc3')}</div>
        <AppButton
          type="button"
          className="p-1 rounded hover:bg-gray-100"
          onClick={() => setOpen(false)}
          title={webMessage('web.ManualPointInput.3fd47edce45b')}
        >
          <X size={16} />
        </AppButton>
      </div>

      <div className="p-3">
        {submissionError && <p role="alert" className="text-xs text-rose-600">{submissionError}</p>}
        <div className="text-xs text-gray-600 mb-2">{webMessage('web.ManualPointInput.336e95a7eeb1')}</div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <div className="text-xs mb-1">X</div>
            <input
              value={xRaw}
              onChange={(e) => setXRaw(e.target.value)}
              className="w-full px-2 py-1 border rounded text-sm"
              placeholder={webMessage('web.ManualPointInput.327a3ae69c85')}
            />
          </div>

          <div>
            <div className="text-xs mb-1">Y</div>
            <input
              value={yRaw}
              onChange={(e) => setYRaw(e.target.value)}
              className="w-full px-2 py-1 border rounded text-sm"
              placeholder={webMessage('web.ManualPointInput.3ac641196325')}
            />
          </div>

          <div>
            <div className="text-xs mb-1">Z</div>
            <input
              value={zRaw}
              onChange={(e) => setZRaw(e.target.value)}
              className="w-full px-2 py-1 border rounded text-sm"
              placeholder={webMessage('web.ManualPointInput.062115ea853c')}
            />
          </div>
        </div>

        <div className="mt-3 flex justify-end">
          <AppButton type="button" className="bg-green-500 text-white px-3 py-1 rounded" onClick={submit}>{webMessage('web.ManualPointInput.c0b3fbff51cc')}</AppButton>
        </div>

        <div className="mt-4 pt-3 border-t">
          <div className="text-xs text-gray-600 mb-2">{webMessage('web.ManualPointInput.ab5743e93784')}<code className="px-1 bg-gray-100 rounded">x,y,z;x,y,z;</code>{webMessage('web.ManualPointInput.60ab743988bb')}<code className="px-1 bg-gray-100 rounded">x,z;x,z;</code>{webMessage('web.ManualPointInput.290eaf1d8870')}<code className="px-1 bg-gray-100 rounded">;</code>{webMessage('web.ManualPointInput.7a1fc7dcca62')}{defaultY}{webMessage('web.ManualPointInput.b7a9524d7c43')}</div>

          <textarea
            value={batchRaw}
            onChange={(e) => setBatchRaw(e.target.value)}
            className="w-full h-24 px-2 py-1 border rounded text-sm font-mono"
            placeholder={webMessage('web.ManualPointInput.7025be54d49d')}
          />

          <div className="mt-2 flex justify-end">
            <AppButton type="button" className="bg-blue-600 text-white px-3 py-1 rounded" onClick={submitBatch}>{webMessage('web.ManualPointInput.3cd7a17bb7ad')}</AppButton>
          </div>
        </div>
      </div>
    </div>
  </DraggablePanel>
)}

    </div>
  );
}
