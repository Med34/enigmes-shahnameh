// Tap versus long press on one element, from pointer events.

export interface PressHandlers {
  onpointerdown(e?: PointerEvent): void;
  onpointerup(): void;
  onpointerleave(): void;
  onpointercancel(): void;
}

/** `onLong` fires as soon as the press has lasted `ms`; lifting earlier is a tap. Leaving or cancelling drops the press. */
export function pressHandler(onTap: () => void, onLong: () => void, ms = 450): PressHandlers {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const drop = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  return {
    onpointerdown(e) {
      if (e && e.button !== 0) return; // main button or touch only
      drop();
      timer = setTimeout(() => {
        timer = null;
        onLong();
      }, ms);
    },
    onpointerup() {
      if (timer === null) return;
      drop();
      onTap();
    },
    onpointerleave: drop,
    onpointercancel: drop,
  };
}
