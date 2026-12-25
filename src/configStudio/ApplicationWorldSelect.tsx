import {webMessage} from '../i18n/web';
import {HelpControl} from './SettingHelp';
import type {ConfigPackageV3} from './types';
export function ApplicationWorldSelect({config,value,onChange}:{config:ConfigPackageV3;value:string;onChange:(value:string)=>void}){
 const worlds=config.application?.worlds.filter(w=>w.enabled)??[];
 return <HelpControl context="ApplicationWorldSelect"><select aria-label={webMessage('web.ApplicationWorldSelect.33650a369521')} className="mt-1 w-full min-w-0 rounded border px-2 py-1" value={value} onChange={e=>onChange(e.target.value)}><option value="">{webMessage('web.ApplicationWorldSelect.fd917ed6af88')}</option>{value&&!worlds.some(w=>w.id===value)?<option value={value}>{webMessage('web.ApplicationWorldSelect.9531a31012b1')}{value}{webMessage('web.ApplicationWorldSelect.068af444b4d6')}</option>:null}{worlds.map(w=><option value={w.id} key={w.id}>{w.label.zh||w.label.en||w.id}</option>)}</select></HelpControl>;
}
