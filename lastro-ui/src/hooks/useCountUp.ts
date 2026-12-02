import { useEffect, useState } from 'react';

export function useCountUp(target: number, enabled = true, duration = 900) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setValue(0);
      return undefined;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return undefined;
    }

    let frame = 0;
    let startTime: number | null = null;
    setValue(0);

    const animate = (time: number) => {
      startTime ??= time;
      const elapsed = Math.min((time - startTime) / duration, 1);
      const progress = 1 - Math.pow(1 - elapsed, 3);
      setValue(target * progress);

      if (elapsed < 1) {
        frame = window.requestAnimationFrame(animate);
      }
    };

    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [duration, enabled, target]);

  return value;
}
