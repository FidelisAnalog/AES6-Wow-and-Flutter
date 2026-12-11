import { useLayoutEffect, useState } from 'react';

/**
 * Embed only: the minimum height that makes the app end where the window ends.
 *
 * The standalone page is at least one window tall (min-height: 100vh), and the empty state centres its
 * file box in that height. Mounted in another site's page the app starts lower down, so "one window
 * tall" becomes "down to the bottom of the window": the window height less what the host page puts
 * above the app. The spacing then follows the window height as it does standalone, and anything the
 * host page has after the app starts just below the window.
 *
 * A host page that puts a lot above the app would leave it almost no height, so the result never goes
 * below three quarters of the window: enough for the file box (37.5vh) to keep room around it.
 *
 * @param {{ current: Element | null }} ref the app's outermost box
 * @param {boolean} enabled
 * @returns {string | undefined} a CSS min-height, or undefined when not enabled
 */
export default function useWindowFill(ref, enabled) {
  const [above, setAbove] = useState(0);

  useLayoutEffect(() => {
    if (!enabled) return undefined;

    const measure = () => {
      const el = ref.current;
      if (!el) return;
      // Distance from the top of the page to the top of the app. It does not depend on the app's height.
      const top = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY));
      setAbove((prev) => (prev === top ? prev : top));
    };

    measure();
    // The host page can change above the app after it mounts: a logo loads, a header fills in.
    const observer = new ResizeObserver(measure);
    observer.observe(document.documentElement);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref, enabled]);

  return enabled ? `max(calc(100vh - ${above}px), 75vh)` : undefined;
}
