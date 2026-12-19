'use client';

import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

let capability: boolean | undefined;

function canRenderWebGL() {
  if (capability !== undefined) return capability;
  try {
    const context = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    capability = Boolean(context);
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { capability = false; }
  return capability;
}

export function useSceneVisibility<T extends HTMLElement>(frame: RefObject<T | null>) {
  const [state, setState] = useState({ capable: false, reduced: false, compact: true });
  const [active, setActive] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const width = window.matchMedia('(max-width: 760px)');
    let nearby = false;
    let observer: IntersectionObserver | undefined;
    function update() {
      const visible = nearby && document.visibilityState === 'visible';
      const compact = width.matches || (navigator.hardwareConcurrency || 8) <= 4;
      setState({ capable: !motion.matches && nearby ? canRenderWebGL() : capability ?? false, reduced: motion.matches, compact });
      setActive(visible);
      if (nearby && !motion.matches) setSeen(true);
    }
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => { nearby = entry.isIntersecting; update(); }, { rootMargin: '100px' });
      observer.observe(element);
    } else nearby = true;
    document.addEventListener('visibilitychange', update);
    motion.addEventListener('change', update);
    width.addEventListener('change', update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
      motion.removeEventListener('change', update);
      width.removeEventListener('change', update);
    };
  }, [frame]);
  return { ...state, active, seen };
}

