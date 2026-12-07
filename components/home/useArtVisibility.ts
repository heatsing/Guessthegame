"use client";

import { useEffect, useRef } from "react";

export function observeArtVisibility(element: HTMLElement, onChange?: (visible: boolean) => void) {
  function update(visible: boolean) {
    element.dataset.inView = String(visible);
    onChange?.(visible);
  }

  if (!("IntersectionObserver" in window)) {
    update(true);
    return () => {};
  }

  const observer = new IntersectionObserver(([entry]) => {
    update(entry.isIntersecting);
  }, { threshold: 0.06 });
  observer.observe(element);
  return () => observer.disconnect();
}

export function useArtVisibility() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (element) return observeArtVisibility(element);
  }, []);

  return ref;
}
