import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { pressHandler } from '../../src/ui/press';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup() {
  const onTap = vi.fn();
  const onLong = vi.fn();
  return { onTap, onLong, h: pressHandler(onTap, onLong) };
}

it('a short press is a tap', () => {
  const { onTap, onLong, h } = setup();
  h.onpointerdown();
  vi.advanceTimersByTime(200);
  h.onpointerup();
  expect(onTap).toHaveBeenCalledTimes(1);
  expect(onLong).not.toHaveBeenCalled();
});

it('holding for 450 ms is a long press, and lifting then is not a tap', () => {
  const { onTap, onLong, h } = setup();
  h.onpointerdown();
  vi.advanceTimersByTime(450);
  expect(onLong).toHaveBeenCalledTimes(1);
  h.onpointerup();
  expect(onTap).not.toHaveBeenCalled();
});

it('leaving or cancelling drops the press', () => {
  const { onTap, onLong, h } = setup();
  h.onpointerdown();
  h.onpointerleave();
  h.onpointerup();
  h.onpointerdown();
  h.onpointercancel();
  vi.advanceTimersByTime(1000);
  h.onpointerup();
  expect(onTap).not.toHaveBeenCalled();
  expect(onLong).not.toHaveBeenCalled();
});
