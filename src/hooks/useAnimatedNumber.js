import { useState, useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/flyToBag';

export function useAnimatedNumber(target, duration = 400) {
  const [displayValue, setDisplayValue] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    if (prefersReducedMotion()) {
      currentRef.current = target;
      setDisplayValue(target);
      return;
    }

    const startVal = currentRef.current;
    const diff = target - startVal;
    if (diff === 0) return;

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + diff * eased);
      currentRef.current = next;
      setDisplayValue(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplayValue(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return displayValue;
}
