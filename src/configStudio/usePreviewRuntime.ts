import {previewFrames} from '../studioCore/editing';
import {useEffect, useRef, useState} from 'react';
import {createApplicationRuntime} from '../core/project/applicationInstance';
import type {ResolvedApplicationWorld} from '../core/project/applicationTypes';
import {riaHost} from '../hosts/ria/host';
import {compileConfigRuntime} from './runtime';
import type {ConfigPackageV3} from './types';
import {previewPatches} from './previewValidation';

type Frame = {
  target: string;
  config: ConfigPackageV3;
  runtime?: ConfigPackageV3;
  viewport?: {world:ResolvedApplicationWorld; offset:number};
  error?: string;
};

/** The last good frame may remain visible during validation. It never activates the page. */
export function usePreviewRuntime(config: ConfigPackageV3, target: string, worldId='') {
  const worker = useRef<Worker>();
  const base = useRef<ConfigPackageV3>();
  const busy = useRef(false);
  const [frames]=useState(()=>previewFrames<ReturnType<typeof createApplicationRuntime>>());
  const [state, setState] = useState<Frame>();

  useEffect(() => {
    const generation = frames.begin();
    function terminate() {
      worker.current?.terminate();
      worker.current = undefined;
      base.current = undefined;
      busy.current = false;
    }
    function publish(frame: Frame, next?: ReturnType<typeof createApplicationRuntime>) {
      if(frames.replace(generation,next))setState(frame);
    }
    function failed(error: string) {
      if (!frames.accepts(generation)) return;
      terminate();
      publish({target, config, error});
    }
    if (busy.current) terminate();
    const timer = setTimeout(() => {
      try {
        const current = worker.current ??= new Worker(new URL('../configRuntime/configurationWorker.ts',import.meta.url),{type:'module'});
        current.onmessage = event => {
          if (!frames.accepts(generation) || event.data.generation !== generation || current !== worker.current || !busy.current) return;
          busy.current = false;
          if (!event.data.valid) return publish({target, config, error:event.data.error});
          try {
            const runtime = compileConfigRuntime(config, true);
            const isolated = createApplicationRuntime({...riaHost, projectId:runtime.projectId, environmentId:'preview'}, runtime.application);
            // React may still render the previous frame after its project has closed.
            // Store only the snapshot needed by Leaflet, never a live handle in state.
            try {
              const world = isolated.applicationWorld(worldId);
              if (worldId && world.id!==worldId) throw new Error('选样世界不在当前配置中。');
              const offset = isolated.getApplicationSettings().preferences.map.leafletOffset;
              publish({target, config, runtime, viewport:{world,offset}}, isolated);
            } catch (error) {
              isolated.dispose();
              throw error;
            }
          } catch (error) { failed(String(error)); }
        };
        current.onerror = () => failed('预览后台核验不可用，请重试；正式核验仍须单独执行。');
        current.postMessage({kind:'preview',generation,...(base.current?{patches:previewPatches(base.current,config)}:{config})});
        base.current = config;
        busy.current = true;
      } catch (error) { failed(String(error)); }
    }, 80);
    return () => { clearTimeout(timer); frames.cancel(); };
  }, [config, target, frames, worldId]);
  useEffect(() => () => {
    worker.current?.terminate();
    worker.current = undefined;
    base.current = undefined;
    busy.current = false;
    frames.close();
  }, [frames]);
  const frame = state?.target === target ? state : undefined;
  return {
    validatedConfig:frame?.config, runtime:frame?.runtime,
    // Changing category/scenario resets its rule frame, not the map viewport.
    // Only a validated project can supply tiles while the next frame is pending.
    viewport:state?.config.projectId === config.projectId ? state.viewport : undefined,
    pending:frame?.config !== config, error:frame?.error,
  };
}
