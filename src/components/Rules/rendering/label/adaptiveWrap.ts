import { displayCharacters, formatMapLabelText } from './labelTextFormat';
export type AdaptiveWrapPolicy={adaptiveWrap?:boolean;minCharsPerLine?:number;maxChars?:number;maxLines?:number;multiline?:boolean};
const cache=new Map<string,string[]>();
/** Full text always wins over abbreviation. Explicit paragraphs and final
 * short lines remain valid; the minimum limits the selected wrap width. */
export function fullLabelWrapCandidates(raw:string,policy:AdaptiveWrapPolicy):string[]{
  if(!policy.adaptiveWrap||policy.multiline===false)return [];
  const key=JSON.stringify([raw,policy.maxChars,policy.minCharsPerLine,policy.maxLines]);
  const hit=cache.get(key);if(hit)return hit;
  const max=Math.max(1,Math.floor(policy.maxChars??10)),min=Math.max(1,Math.min(max,Math.floor(policy.minCharsPerLine??5)));
  const maxLines=Math.max(1,Math.floor(policy.maxLines??3));
  const longest=Math.max(1,...raw.replace(/\r\n?/g,'\n').split('\n').map(p=>displayCharacters(p).length));
  const result:string[]=[],seen=new Set<string>();
  for(let width=Math.min(max,Math.max(min,longest));width>=min;width--){
    const text=formatMapLabelText(raw,{perLine:width,maxLines:Number.MAX_SAFE_INTEGER});
    if(text.split('\n').length<=maxLines&&!seen.has(text)){seen.add(text);result.push(text);}
  }
  if(cache.size>=256)cache.clear();cache.set(key,result);return result;
}
