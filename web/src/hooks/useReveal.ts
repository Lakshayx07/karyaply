import { useCallback, useEffect, useState } from 'react';

export function useReveal<T extends HTMLElement = HTMLDivElement>(threshold = 0.02) {
  const [node, setNode] = useState<T | null>(null);
  const [visible, setVisible] = useState(false);

  const ref = useCallback((el: T | null) => {
    setNode(el);
  }, []);

  useEffect(() => {
    if (!node || visible) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    // Reveal immediately if already inside or above the viewport (e.g. after hash jump or tab switch)
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight + 60 && rect.bottom > -60) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            setVisible(true);
            observer.disconnect();
            return;
          }
        }
      },
      { threshold, rootMargin: '80px 0px 80px 0px' }
    );

    observer.observe(node);

    // Extra safety net so content can never get permanently stuck invisible
    const safetyTimer = window.setTimeout(() => {
      setVisible(true);
    }, 900);

    return () => {
      observer.disconnect();
      window.clearTimeout(safetyTimer);
    };
  }, [node, visible, threshold]);

  return { ref, visible };
}
