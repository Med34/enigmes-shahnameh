// Screens as hash routes: #/, #/play/<level>, #/stats, #/about, #/bench (hidden timing page).
import { LEVELS } from '../engine/levels';
import type { Level } from '../engine/types';

export type Route =
  | { name: 'home' }
  | { name: 'play'; level: Level }
  | { name: 'stats' }
  | { name: 'about' }
  | { name: 'bench' };

const isLevel = (s: string): s is Level => Object.hasOwn(LEVELS, s);

export function parseRoute(hash: string): Route {
  const [screen, arg] = hash.replace(/^#\/?/, '').split('/');
  if (screen === 'play' && arg !== undefined && isLevel(arg)) return { name: 'play', level: arg };
  if (screen === 'stats' || screen === 'about' || screen === 'bench') return { name: screen };
  return { name: 'home' };
}

export function hrefOf(route: Route): string {
  return route.name === 'home' ? '#/' : route.name === 'play' ? `#/play/${route.level}` : `#/${route.name}`;
}
