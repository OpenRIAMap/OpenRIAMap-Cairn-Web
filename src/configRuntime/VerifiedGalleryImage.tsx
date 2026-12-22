import {useEffect, useRef, useState, type ImgHTMLAttributes} from 'react';
import {readVerifiedGalleryImage, resolveProjectImage, type ProjectGallery} from './projectGallery';

export function useVerifiedGalleryImage(url: string, gallery: ProjectGallery | undefined, enabled = true, attempt = 0) {
  const [state, setState] = useState<{key: string; src?: string; error?: string}>();
  const {image, missing} = resolveProjectImage(url, gallery);
  const key = JSON.stringify([url, gallery?.sha256, gallery?.source, attempt]);
  useEffect(() => {
    if (!enabled || !gallery || !image) return;
    const controller = new AbortController();
    let objectUrl: string | undefined;
    void readVerifiedGalleryImage(image, gallery, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setState({key, src: objectUrl});
    }).catch(error => {
      if (!controller.signal.aborted) setState({key, error: String(error)});
    });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [enabled, gallery, image, key]);
  if (!url) return {};
  if (missing) return {error: '图片未列入当前图库'};
  if (!image) return {src: url};
  return state?.key === key ? state : {};
}

export function VerifiedGalleryImage({url, gallery, defer = false, ...props}: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  url: string; gallery: ProjectGallery | undefined; defer?: boolean;
}) {
  const element = useRef<HTMLImageElement>(null);
  const [visible, setVisible] = useState(!defer);
  useEffect(() => {
    if (visible || !element.current) return;
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setVisible(true);
    }, {rootMargin: '120px'});
    observer.observe(element.current);
    return () => observer.disconnect();
  }, [visible]);
  const {src, error} = useVerifiedGalleryImage(url, gallery, visible);
  return <img {...props} ref={element} src={src} title={error ?? props.title}/>;
}
