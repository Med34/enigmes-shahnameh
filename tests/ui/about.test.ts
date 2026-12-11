import { render } from '@testing-library/svelte';
import { expect, it } from 'vitest';
import About from '../../src/ui/About.svelte';

it('explains directions and « juste à côté »', () => {
  const text = render(About).container.textContent ?? '';
  expect(text).toContain('Le nord est en haut du plan.');
  expect(text).toContain('« Plus au sud que Rostam » : sur une ligne plus basse que la sienne, pas forcément juste en dessous');
  expect(text).toContain('« Juste à côté » d\'un objet : sur une case qui le touche par un côté, dans la même pièce.');
});
