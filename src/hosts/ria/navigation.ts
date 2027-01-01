import type {NavigationSignal as Signal} from '#cairn/navigation';
/** Cooperative scheduling belongs to the host, including the browser task queue. */
export function navigationSignal(signal?:AbortSignal):Signal {
  return {
    throwIfAborted(){signal?.throwIfAborted();},
    yieldTask:()=>new Promise<void>(resolve=>{
      const channel=new MessageChannel();
      channel.port1.onmessage=()=>{channel.port1.close();channel.port2.close();resolve();};
      channel.port2.postMessage(0);
    })
  };
}
