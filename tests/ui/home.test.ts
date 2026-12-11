import { fireEvent, render } from '@testing-library/svelte';
import { afterEach, expect, it, vi } from 'vitest';
import Home from '../../src/ui/Home.svelte';
import { updates } from '../../src/ui/updates.svelte';

const NONE = { medium: false, hard: false, expert: false };

afterEach(() => {
  updates.apply = null;
});

it('shows the version it was built from', () => {
  const r = render(Home, { saved: NONE, onNew: () => {} });
  expect(r.getByText(`Version ${__APP_VERSION__}`)).toBeTruthy();
});

it('offers « Nouvelle version disponible » only once a new version is waiting', async () => {
  const r = render(Home, { saved: NONE, onNew: () => {} });
  expect(r.queryByRole('button', { name: 'Nouvelle version disponible' })).toBeNull();
  const apply = vi.fn();
  updates.apply = apply;
  const button = await r.findByRole('button', { name: 'Nouvelle version disponible' });
  await fireEvent.click(button);
  expect(apply).toHaveBeenCalledTimes(1);
});
