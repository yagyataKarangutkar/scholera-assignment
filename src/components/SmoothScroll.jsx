import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap, prefersReducedMotion, ScrollTrigger } from '../utils/motion';

function canUseLenis() {
  if (typeof window === 'undefined') return false;
  if (prefersReducedMotion()) return false;
  const finePointer =
    window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  return finePointer && window.innerWidth >= 1024;
}

export default function SmoothScroll({ children }) {
  useEffect(() => {
    let lenis = null;
    let tickFn = null;

    const setup = () => {
      const enabled = canUseLenis();
      if (enabled && !lenis) {
        lenis = new Lenis({
          duration: 0.9,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          touchMultiplier: 1,
        });
        window.__scholeraLenis = lenis;
        lenis.on('scroll', ScrollTrigger.update);
        tickFn = (time) => {
          lenis?.raf(time * 1000);
        };
        gsap.ticker.add(tickFn);
        gsap.ticker.lagSmoothing(0);
      } else if (!enabled && lenis) {
        if (tickFn) gsap.ticker.remove(tickFn);
        lenis.destroy();
        lenis = null;
        tickFn = null;
        delete window.__scholeraLenis;
      }
    };

    setup();

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setup();
    window.addEventListener('resize', onChange);
    reducedQuery.addEventListener?.('change', onChange);

    return () => {
      window.removeEventListener('resize', onChange);
      reducedQuery.removeEventListener?.('change', onChange);
      if (tickFn) gsap.ticker.remove(tickFn);
      if (lenis) {
        lenis.destroy();
        delete window.__scholeraLenis;
      }
    };
  }, []);

  return children;
}
