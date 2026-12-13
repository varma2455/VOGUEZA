import { useEffect } from 'react';

export function useScrollReveal(deps = []) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.reveal'));
    if (!els.length) return;

    const revealVisibleOrPassed = () => {
      const vh = window.innerHeight || 900;
      els.forEach((el) => {
        if (el.classList.contains('is-visible')) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 1.05) {
          el.classList.add('is-visible');
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '80px 0px 80px 0px' }
    );

    els.forEach((el) => observer.observe(el));
    revealVisibleOrPassed();
    window.addEventListener('scroll', revealVisibleOrPassed, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', revealVisibleOrPassed);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
