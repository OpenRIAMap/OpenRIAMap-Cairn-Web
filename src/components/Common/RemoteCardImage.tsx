import {useEffect,useRef,type ImgHTMLAttributes} from 'react';
import {isOfflineMode} from '../../offline/mode';
import {requestOfflineVisibleImage} from '@/lib/offlineVisibleImage';
/** Card-only photo: visible network demand, deliberately not a map cache item. */
export function RemoteCardImage({src,onError,...props}:ImgHTMLAttributes<HTMLImageElement>){
  const ref=useRef<HTMLImageElement>(null);
  useEffect(()=>{
    const image=ref.current;if(!isOfflineMode()||!src||!image)return;
    const visible=()=>{const bounds=image.getBoundingClientRect();return image.isConnected&&bounds.width>0&&bounds.height>0&&bounds.bottom>0&&bounds.right>0&&bounds.top<innerHeight&&bounds.left<innerWidth;};
    return requestOfflineVisibleImage(image,src,()=>{},()=>{},visible);
  },[src]);
  return <img {...props} ref={ref} src={isOfflineMode()?undefined:src} onError={isOfflineMode()?undefined:onError}/>;
}
