import {useEffect, useRef, useState} from 'react';
import {createApplicationRuntime} from '../core/project/applicationInstance';
import {riaHost} from '../hosts/ria/host';
import {compileConfigRuntime} from './runtime';
import type {ConfigPackageV3} from './types';
import {previewPatches} from './previewValidation';

type Frame = {
  target: string;
  config: ConfigPackageV3;
  runtime?: ConfigPackageV3;
  project?: ReturnType<typeof createApplicationRuntime>;
  error?: string;
};

/** The last good frame may remain visible during validation. It never activates the page. */
export function usePreviewRuntime(config: ConfigPackageV3, target: string) {
  const worker = useRef<Worker>();
  const base = useRef<ConfigPackageV3>();
  const busy = useRef(false);
  const sequence = useRef(0);
  const project = useRef<Frame['project']>();
  const [state, setState] = useState<Frame>();

  useEffect(() => {
    const generation = ++sequence.current;
    function terminate() {
      worker.current?.terminate();
      worker.current = undefined;
      base.current = undefined;
      busy.current = false;
    }
    function publish(frame: Frame) {
      const previous = project.current;
      project.current = frame.project;
      setState(frame);
      previous?.dispose();
    }
    function failed(error: string) {
      if (generation !== sequence.current) return;
      terminate();
      publish({target, config, error});
    }
    if (busy.current) terminate();
    const timer = setTimeout(() => {
      try {
        const current = worker.current ??= new Worker(new URL('../configRuntime/configurationWorker.ts',import.meta.url),{type:'module'});
        current.onmessage = event => {
          if (generation !== sequence.current || event.data.generation !== generation || current !== worker.current || !busy.current) return;
          busy.current = false;
          if (!event.data.valid) return publish({target, config, error:event.data.error});
          try {
            const runtime = compileConfigRuntime(config, true);
            const isolated = createApplicationRuntime({...riaHost, projectId:runtime.projectId, environmentId:'preview'}, runtime.application);
            publish({target, config, runtime, project:isolated});
          } catch (error) { failed(String(error)); }
        };
        current.onerror = () => failed('预览后台核验不可用，请重试；正式核验仍须单独执行。');
        current.postMessage({kind:'preview',generation,...(base.current?{patches:previewPatches(base.current,config)}:{config})});
        base.current = config;
        busy.current = true;
      } catch (error) { failed(String(error)); }
    }, 80);
    return () => { clearTimeout(timer); ++sequence.current; };
  }, [config, target]);
  useEffect(() => () => {
    worker.current?.terminate();
    worker.current = undefined;
    base.current = undefined;
    busy.current = false;
    project.current?.dispose();
    project.current = undefined;
  }, []);
  const frame = state?.target === target ? state : undefined;
  return {
    validatedConfig:frame?.config, runtime:frame?.runtime, project:frame?.project,
    pending:frame?.config !== config, error:frame?.error,
  };
}
