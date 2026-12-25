import {webMessage} from '../../i18n/web';
import {useState} from 'react';
import {UserRound} from 'lucide-react';
import {cachedUser,cacheUser} from '@/store/userPrefill';
import AppButton from '@/components/ui/AppButton';

export function UserPrefillSettings(){
  const [value,setValue]=useState(cachedUser),[message,setMessage]=useState(''),[error,setError]=useState(false);
  return <section className="space-y-3" aria-labelledby="user-prefill-heading">
    <h3 id="user-prefill-heading" className="flex items-center gap-2 text-sm font-medium text-gray-700"><UserRound className="h-4 w-4"/>{webMessage('web.UserPrefillSettings.2200126d7286')}</h3>
    <div className="space-y-2 rounded-lg bg-gray-50 p-3 text-sm"><label className="block">{webMessage('web.UserPrefillSettings.1a3f0617d6de')}<input aria-label={webMessage('web.UserPrefillSettings.82c44ec54a89')} className="mt-1 w-full rounded border px-2 py-1" value={value} onChange={event=>setValue(event.target.value)}/></label>
      <AppButton type="button" className="rounded border px-3 py-1" onClick={()=>{try{cacheUser(value);setValue(value.trim());setError(false);setMessage(value.trim()?webMessage('web.UserPrefillSettings.5e953cab6a2b'):webMessage('web.UserPrefillSettings.551717dbb68a'));}catch(error){setError(true);setMessage(error instanceof Error?error.message:webMessage('web.UserPrefillSettings.bae51fa846e3'));}}}>{webMessage('web.UserPrefillSettings.e3ca04a9cb13')}</AppButton>
      <p className="text-xs opacity-75">{webMessage('web.UserPrefillSettings.f80e69f131fd')}</p>
      {message?<p role={error?'alert':'status'} className={error?'text-red-500':''}>{message}</p>:null}
    </div>
  </section>;
}
