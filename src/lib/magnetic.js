import { prefersReducedMotion } from './flyToBag';

const MAX_OFFSET_PX = 8;

function canUseMagnetic() {
  if (typeof window === 'undefined') return false;
  if (prefersReducedMotion()) return false;
  return window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
}

export function handleMagneticMove(e) {
  if (!canUseMagnetic()) return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const normX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
  const normY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

  const offsetX = Math.max(-MAX_OFFSET_PX, Math.min(MAX_OFFSET_PX, normX * MAX_OFFSET_PX));
  const offsetY = Math.max(-MAX_OFFSET_PX, Math.min(MAX_OFFSET_PX, normY * MAX_OFFSET_PX));

  el.style.setProperty('--mag-x', `${offsetX.toFixed(2)}px`);
  el.style.setProperty('--mag-y', `${offsetY.toFixed(2)}px`);
}

export function handleMagneticLeave(e) {
  const el = e.currentTarget;
  el.style.setProperty('--mag-x', '0px');
  el.style.setProperty('--mag-y', '0px');
}
