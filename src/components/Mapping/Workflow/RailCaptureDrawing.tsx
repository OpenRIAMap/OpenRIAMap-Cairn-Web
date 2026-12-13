import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowLeft,Check} from 'lucide-react';
import AppButton from '../../ui/AppButton';
import type {ClassificationPath,GeometryKind} from '@/configStudio/types';
import type {MultipartGeometry} from '@/core/geometry/multipartGeometry';
import type {WorkflowBridge,WorkflowDrawingDraft} from './WorkflowHost';

export type RailPrivateDrawing={geometry?:MultipartGeometry;drawing?:WorkflowDrawingDraft};
export const captureButton='border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100';
export function RailCaptureDrawing({identity,title,summary,path,kind,allowParts=false,bridge,initial,onBack,onConfirm,returning=false,onCancel,color}:{identity:string;title:string;summary?:ReactNode|((geometry?:MultipartGeometry)=>ReactNode);path:ClassificationPath;kind:GeometryKind;allowParts?:boolean;bridge:WorkflowBridge;initial?:RailPrivateDrawing;onBack:(value:RailPrivateDrawing)=>void;onConfirm:(value:RailPrivateDrawing)=>void;returning?:boolean;onCancel?:()=>void;color?:string}){
  const latest=useRef({bridge,initial});latest.current={bridge,initial};
  const saved=useRef<RailPrivateDrawing>(initial??{});
  const [drawingReady,setDrawingReady]=useState(false);
  useEffect(()=>{bridge.setDrawingColorHint?.(color);return()=>bridge.setDrawingColorHint?.(undefined);},[color]);
  const archive=():RailPrivateDrawing=>{
    const b=latest.current.bridge,drawing=b.getDrawingDraft?.();
    saved.current=drawing?{geometry:structuredClone(drawing.geometry),drawing:structuredClone(drawing)}:{geometry:b.getDrawingGeometry?b.getDrawingGeometry()??undefined:saved.current.geometry};
    return saved.current;
  };
  useEffect(()=>{const b=latest.current.bridge;b.setDrawingTarget?.(path,allowParts);b.setDrawMode(kind==='Point'?'point':kind==='LineString'?'polyline':'polygon');if(saved.current.drawing)b.restoreDrawingDraft?.(saved.current.drawing);else if(saved.current.geometry)b.setDrawingGeometry?.(saved.current.geometry);setDrawingReady(true);return()=>{archive();b.suspendDrawMode();b.clearTempPoints();};},[identity]);
  return <section aria-label={title+'绘制'} className="space-y-3"><h3 className="text-sm font-semibold">{title}</h3>{typeof summary==='function'?summary(drawingReady?bridge.getDrawingGeometry?.()??initial?.geometry:initial?.geometry):summary}<p className="text-xs opacity-70">使用现有地图绘图工具。完成后隐藏暂存，最后一同输出。</p><div className="flex flex-wrap justify-between gap-2"><AppButton className={captureButton} onClick={()=>returning?onCancel?.():onBack(archive())}><ArrowLeft size={17}/>{returning?'取消修改':'上一步'}</AppButton><AppButton className={captureButton} onClick={()=>onConfirm(archive())}><Check size={17}/>{returning?'返回':'暂存并下一步'}</AppButton></div></section>;
}
