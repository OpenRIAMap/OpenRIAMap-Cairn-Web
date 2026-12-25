import {webMessage} from '../i18n/web';
import type {SelectOption} from './types';

/** The existing standard yes/no control, shared without changing its behavior. */
export function WorkflowToggleInput({value,onChange,options=[]}:{value:unknown;onChange:(value:boolean|undefined)=>void;options?:SelectOption[]}){
  return <span className="grid w-full grid-cols-2 self-start overflow-hidden rounded border text-sm" role="group" aria-label={webMessage('web.WorkflowToggleInput.8c65b915ad51')}>{([true,false] as const).map(choice=><button type="button" key={String(choice)} aria-pressed={value===choice} className={`min-w-0 px-3 py-1 ${!choice?'border-l ':''}${value===choice?'bg-blue-600 text-white':'bg-white'}`} onClick={()=>onChange(value===choice?undefined:choice)}>{options.find(o=>o.value===String(choice))?.label.zh??(choice?'是':'否')}</button>)}</span>;
}
