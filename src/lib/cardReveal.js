import { prefersReducedMotion } from './flyToBag';

let sharedObserver = null;

function getObserver() {
  if (sharedObserver || typeof window === 'undefined') return sharedObserver;

  sharedObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => {
          const dy = a.boundingClientRect.top - b.boundingClientRect.top;
          if (Math.abs(dy) > 16) return dy;
          return a.boundingClientRect.left - b.boundingClientRect.left;
        });

      visible.forEach((entry, batchIdx) => {
        const el = entry.target;
        if (el.dataset.revealed === 'true') {
          sharedObserver.unobserve(el);
          return;
        }
        // Cap at 8 cards per batch, 50ms stagger each (0..350ms)
        const delayMs = Math.min(batchIdx, 7) * 50;
        el.style.setProperty('--card-delay', `${delayMs}ms`);
        el.dataset.revealed = 'true';
        el.classList.add('is-revealed');
        sharedObserver.unobserve(el);
      });
    },
    { threshold: 0.08, rootMargin: '40px 0px 40px 0px' }
  );

  return sharedObserver;
}

export function observeCardReveal(el) {
  if (!el) return () => {};
  if (el.dataset.revealed === 'true') {
    el.classList.add('is-revealed');
    return () => {};
  }
  if (prefersReducedMotion()) {
    el.style.setProperty('--card-delay', '0ms');
    el.dataset.revealed = 'true';
    el.classList.add('is-revealed');
    return () => {};
  }

  const observer = getObserver();
  observer?.observe(el);
  return () => observer?.unobserve(el);
}
