import { useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";

type CookieDrag<Guess> = {
  button: HTMLButtonElement;
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
  guess: Guess;
  label: string;
};

export function useCookieDrag<Guess>(
  target: RefObject<HTMLDivElement | null>,
  ghost: RefObject<HTMLDivElement | null>,
  feed: (guess: Guess) => void,
) {
  const [label, setLabel] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const drag = useRef<CookieDrag<Guess> | null>(null);
  const suppressed = useRef<HTMLButtonElement | null>(null);

  function inside(event: PointerEvent<HTMLButtonElement>) {
    const box = target.current?.getBoundingClientRect();
    return !!box && event.clientX >= box.left && event.clientX <= box.right
      && event.clientY >= box.top && event.clientY <= box.bottom;
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    if (!active.moved) {
      if (Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < 8) return;
      active.moved = true;
      setLabel(active.label);
    }
    ghost.current?.style.setProperty("--drag-x", event.clientX + "px");
    ghost.current?.style.setProperty("--drag-y", event.clientY + "px");
    const hovered = inside(event);
    if (hovered !== target.current?.hasAttribute("data-hovered")) {
      target.current?.toggleAttribute("data-hovered", hovered);
      setOver(hovered);
    }
  }

  function finish(event: PointerEvent<HTMLButtonElement>, canceled = false) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    drag.current = null;
    if (!active.moved) return;
    suppressed.current = active.button;
    target.current?.removeAttribute("data-hovered");
    setLabel(null);
    setOver(false);
    if (!canceled && inside(event)) feed(active.guess);
  }

  function bind(guess: Guess, caption: string) {
    return {
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (!event.isPrimary || event.button !== 0 || !caption || drag.current) return;
        suppressed.current = null;
        drag.current = {
          button: event.currentTarget,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          moved: false,
          guess,
          label: caption,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove: move,
      onPointerUp: finish,
      onPointerCancel: (event: PointerEvent<HTMLButtonElement>) => finish(event, true),
      onLostPointerCapture: (event: PointerEvent<HTMLButtonElement>) => finish(event, true),
      onClickCapture(event: MouseEvent<HTMLButtonElement>) {
        if (event.detail === 0 || suppressed.current !== event.currentTarget) return;
        suppressed.current = null;
        event.preventDefault();
        event.stopPropagation();
      },
    };
  }

  return { label, active: label !== null, over, bind };
}
