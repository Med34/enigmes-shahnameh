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

it('the level button resumes a game in progress; « Nouvelle énigme » starts another', async () => {
  location.hash = '#/';
  const onNew = vi.fn();
  const r = render(Home, { saved: { ...NONE, medium: true }, onNew });
  expect(r.queryByText('Reprendre')).toBeNull();
  expect(r.getByText(/partie en cours/)).toBeTruthy();
  await fireEvent.click(r.getByRole('button', { name: 'Moyen 6×6' }));
  expect(onNew).not.toHaveBeenCalled();
  expect(location.hash).toBe('#/play/medium');
  await fireEvent.click(r.getByRole('button', { name: 'Nouvelle énigme' }));
  expect(onNew).toHaveBeenCalledWith('medium');
});

it('without a game in progress, the level button starts one', async () => {
  const onNew = vi.fn();
  const r = render(Home, { saved: NONE, onNew });
  expect(r.queryByRole('button', { name: 'Nouvelle énigme' })).toBeNull();
  await fireEvent.click(r.getByRole('button', { name: 'Moyen 6×6' }));
  expect(onNew).toHaveBeenCalledWith('medium');
});
