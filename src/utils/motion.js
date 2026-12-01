import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export const DURATION = {
  fast: 0.15,
  base: 0.25,
  slow: 0.35,
};

export const EASE = 'power2.out';
export const EASE_TOGGLE = 'power2.inOut';

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const MOTION_ENABLED = !prefersReducedMotion();

export function shouldAnimate() {
  return typeof window !== 'undefined' && !prefersReducedMotion();
}

export function fadeSlideIn(el, { y = 8, x = 0, duration = DURATION.base } = {}) {
  if (!el || !shouldAnimate()) return null;
  return gsap.fromTo(
    el,
    { opacity: 0, y, x },
    {
      opacity: 1,
      y: 0,
      x: 0,
      duration,
      ease: EASE,
      clearProps: 'transform,opacity',
    }
  );
}

export function staggerIn(
  els,
  { y = 8, limit = 8, stagger = 0.04, duration = DURATION.base } = {}
) {
  if (!els || !shouldAnimate()) return null;
  const targets = Array.from(els).slice(0, limit);
  if (targets.length === 0) return null;
  return gsap.fromTo(
    targets,
    { opacity: 0, y },
    {
      opacity: 1,
      y: 0,
      duration,
      stagger,
      ease: EASE,
      clearProps: 'transform,opacity',
    }
  );
}

export function slideInPanel(el, side = 'right') {
  if (!el || !shouldAnimate()) return null;
  const fromVars =
    side === 'bottom'
      ? { opacity: 0, y: 24, x: 0 }
      : side === 'left'
        ? { opacity: 0, x: -24, y: 0 }
        : { opacity: 0, x: 24, y: 0 };

  return gsap.fromTo(el, fromVars, {
    opacity: 1,
    x: 0,
    y: 0,
    duration: DURATION.base,
    ease: EASE,
    clearProps: 'transform,opacity',
  });
}

export function dialogPopIn(el) {
  if (!el || !shouldAnimate()) return null;
  return gsap.fromTo(
    el,
    { opacity: 0, scale: 0.98 },
    {
      opacity: 1,
      scale: 1,
      duration: DURATION.fast,
      ease: EASE,
      clearProps: 'transform,opacity',
    }
  );
}

export function collapseHeight(el, open) {
  if (!el || !shouldAnimate()) return null;
  if (open) {
    const target = el.scrollHeight;
    return gsap.fromTo(
      el,
      { height: 0, opacity: 0 },
      {
        height: target,
        opacity: 1,
        duration: DURATION.base,
        ease: EASE_TOGGLE,
        clearProps: 'height,opacity',
      }
    );
  }
  return gsap.to(el, {
    height: 0,
    opacity: 0,
    duration: DURATION.base,
    ease: EASE_TOGGLE,
  });
}

export function countUp(el, to, duration = 0.5) {
  if (!el) return null;
  const target = Number(to) || 0;
  if (!shouldAnimate() || target === 0) {
    el.textContent = String(target);
    return null;
  }
  const obj = { val: 0 };
  return gsap.to(obj, {
    val: target,
    duration: Math.min(0.6, duration),
    ease: EASE,
    onUpdate: () => {
      el.textContent = String(Math.round(obj.val));
    },
  });
}

export function scrollElementIntoView(el) {
  if (!el) return;
  if (typeof window !== 'undefined' && window.__scholeraLenis) {
    window.__scholeraLenis.scrollTo(el, { offset: -24 });
    return;
  }
  el.scrollIntoView({
    behavior: shouldAnimate() ? 'smooth' : 'auto',
    block: 'center',
  });
}

export { gsap, ScrollTrigger };
