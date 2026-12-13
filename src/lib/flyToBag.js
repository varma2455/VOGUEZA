export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * GPU-accelerated fly-to-bag animation using only transform and opacity.
 * Emits 'vogueza:bag-bump' when the thumbnail arrives at the navbar bag icon.
 */
export function launchFlyToBag(sourceEl) {
  if (typeof window === 'undefined') return;

  const notifyBump = () => {
    window.dispatchEvent(new CustomEvent('vogueza:bag-bump'));
  };

  if (prefersReducedMotion() || !sourceEl) {
    notifyBump();
    return;
  }

  const targetEl = document.querySelector('[data-bag-target="true"]');
  if (!targetEl) {
    notifyBump();
    return;
  }

  const srcRect = sourceEl.getBoundingClientRect();
  const dstRect = targetEl.getBoundingClientRect();
  if (!srcRect.width || !dstRect.width) {
    notifyBump();
    return;
  }

  const thumbWidth = 54;
  const thumbHeight = 72;
  const startX = srcRect.left + srcRect.width / 2 - thumbWidth / 2;
  const startY = srcRect.top + srcRect.height / 2 - thumbHeight / 2;
  const endX = dstRect.left + dstRect.width / 2 - thumbWidth / 2;
  const endY = dstRect.top + dstRect.height / 2 - thumbHeight / 2;

  const deltaX = endX - startX;
  const deltaY = endY - startY;

  const ghost = document.createElement('img');
  ghost.src = sourceEl.currentSrc || sourceEl.src;
  ghost.alt = '';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.className = 'fly-to-bag-ghost';
  ghost.style.left = `${startX}px`;
  ghost.style.top = `${startY}px`;
  ghost.style.width = `${thumbWidth}px`;
  ghost.style.height = `${thumbHeight}px`;
  document.body.appendChild(ghost);

  const midX = deltaX * 0.48;
  const midY = Math.min(deltaY * 0.45, -48) - 32;

  const anim = ghost.animate(
    [
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 0.95 },
      { transform: `translate3d(${midX}px, ${midY}px, 0) scale(0.72)`, opacity: 0.9, offset: 0.45 },
      { transform: `translate3d(${deltaX}px, ${deltaY}px, 0) scale(0.24)`, opacity: 0.15 },
    ],
    {
      duration: 620,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    }
  );

  const cleanup = () => {
    ghost.remove();
    notifyBump();
  };

  anim.onfinish = cleanup;
  anim.oncancel = () => ghost.remove();
}
