import { useEffect, useId, useRef } from 'react';

const MAX_SHIFT = 15;
const FULL_SHIFT_DISTANCE = 420; // на таком расстоянии от кота зрачки доходят до края глаза

// Зрачки двигаются напрямую через CSS-переменные, чтобы не перерисовывать React на каждый пиксель
function useFollowPointer(enabled: boolean) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!enabled) return;

    function look(event: PointerEvent) {
      const svg = ref.current;
      if (!svg) return;
      const box = svg.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const distance = Math.hypot(dx, dy) || 1;
      const shift = Math.min(1, distance / FULL_SHIFT_DISTANCE) * MAX_SHIFT;
      svg.style.setProperty('--look-x', `${(dx / distance) * shift}px`);
      svg.style.setProperty('--look-y', `${(dy / distance) * shift * 0.6}px`);
    }

    window.addEventListener('pointermove', look, { passive: true });
    return () => window.removeEventListener('pointermove', look);
  }, [enabled]);

  return ref;
}

const BODY =
  'M150 560 C150 470 200 420 300 420 C400 420 450 470 450 560 Z M96 62 C98 40 118 36 134 50 L222 118 C270 106 330 106 378 118 L466 50 C482 36 502 40 504 62 L520 236 C530 366 430 448 300 448 C170 448 70 366 80 236 Z';

function Eye({ cx, closed, clipId }: { cx: number; closed: boolean; clipId: string }) {
  if (closed) {
    return <path d={`M${cx - 48} 262 q48 34 96 0`} fill="none" strokeWidth="11" />;
  }
  return (
    <>
      <clipPath id={clipId}>
        <ellipse cx={cx} cy="254" rx="52" ry="46" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect x={cx - 60} y="200" width="120" height="110" fill="white" stroke="none" />
        <g style={{ transform: 'translate(var(--look-x, 0px), var(--look-y, 0px))' }}>
          <ellipse cx={cx} cy="264" rx="21" ry="25" fill="var(--color-ink)" stroke="none" />
          <circle cx={cx + 8} cy="258" r="6" fill="white" stroke="none" />
        </g>
        {/* Полуопущенное веко: именно оно делает взгляд скептическим */}
        <path d={`M${cx - 62} 190 h124 v48 h-124 z`} fill="var(--color-cat)" />
      </g>
      <ellipse cx={cx} cy="254" rx="52" ry="46" fill="none" />
    </>
  );
}

interface CatProps {
  className?: string;
  eyesClosed?: boolean;
}

// Наклейка с белым контуром, как вырезанный из фото кот на фоне хромакея
export function Cat({ className, eyesClosed = false }: CatProps) {
  const ref = useFollowPointer(!eyesClosed);
  const id = useId();

  return (
    <svg
      ref={ref}
      viewBox="40 10 520 550"
      className={className}
      stroke="var(--color-ink)"
      strokeWidth="9"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label={eyesClosed ? 'Orange cat with its eyes shut' : 'Orange cat, not impressed'}
    >
      <path d={BODY} fill="white" stroke="white" strokeWidth="40" />
      <path
        d="M150 580 C150 470 200 420 300 420 C400 420 450 470 450 580 Z"
        fill="var(--color-cat)"
      />
      <path d="M248 440 C240 500 246 540 252 580 H348 C354 540 360 500 352 440 Z" fill="white" />
      <path
        d="M96 62 C98 40 118 36 134 50 L222 118 C270 106 330 106 378 118 L466 50 C482 36 502 40 504 62 L520 236 C530 366 430 448 300 448 C170 448 70 366 80 236 Z"
        fill="var(--color-cat)"
      />
      <path d="M126 90 L186 136 L120 176 Z" fill="var(--color-tongue)" strokeWidth="7" />
      <path d="M474 90 L414 136 L480 176 Z" fill="var(--color-tongue)" strokeWidth="7" />
      <path d="M300 120 v52 M256 126 l6 38 M344 126 l-6 38" fill="none" strokeWidth="13" />
      <path
        d="M300 312 C244 296 194 330 200 372 C206 414 262 424 300 402 C338 424 394 414 400 372 C406 330 356 296 300 312 Z"
        fill="white"
        stroke="none"
      />
      <Eye cx={206} closed={eyesClosed} clipId={`${id}-left`} />
      <Eye cx={394} closed={eyesClosed} clipId={`${id}-right`} />
      <path d="M276 316 h48 l-24 26 z" fill="var(--color-tongue)" strokeWidth="7" />
      <path d="M300 342 v18 M250 384 q26 -24 50 -24 q24 0 50 24" fill="none" />
      <path
        d="M168 350 L64 334 M168 372 L70 386 M432 350 L536 334 M432 372 L530 386"
        fill="none"
        strokeWidth="6"
      />
    </svg>
  );
}
