// The five settings. Room names and phrases are French UI text; each place favours some objects.
import type { ObjectKind, Room } from './types';

export interface PlaceDef {
  id: string;
  /** Puzzle title shown in the game (French). */
  title: string;
  rooms: Room[];
  /** Relative weights used when drawing objects; missing kinds are never drawn. */
  objectWeights: Partial<Record<ObjectKind, number>>;
}

const room = (name: string, inPhrase: string): Room => ({ name, inPhrase });

export const PLACES: PlaceDef[] = [
  {
    id: 'kay-kavus-palace',
    title: 'Le palais de Kay Kavus',
    rooms: [
      room('Salle du trône', 'dans la salle du trône'),
      room('Jardin', 'dans le jardin'),
      room('Temple du feu', 'au temple du feu'),
      room('Bibliothèque', 'dans la bibliothèque'),
      room('Hammam', 'au hammam'),
      room('Écuries', 'aux écuries'),
      room('Cuisines', 'aux cuisines'),
      room('Galerie', 'dans la galerie'),
      room('Salle des banquets', 'dans la salle des banquets'),
      room('Trésor', 'dans la salle du trésor'),
      room('Terrasse', 'sur la terrasse'),
    ],
    objectWeights: { rug: 3, cushion: 2, column: 3, pool: 2, altar: 1, cypress: 1 },
  },
  {
    id: 'afrasiyab-fortress',
    title: "La forteresse d'Afrasiyab",
    rooms: [
      room("Salle d'armes", "dans la salle d'armes"),
      room('Donjon', 'dans le donjon'),
      room('Remparts', 'sur les remparts'),
      room('Cachot', 'au cachot'),
      room('Cour', 'dans la cour'),
      room('Écuries', 'aux écuries'),
      room('Tour de guet', 'dans la tour de guet'),
      room('Forge', 'à la forge'),
      room('Salle du conseil', 'dans la salle du conseil'),
      room('Temple du feu', 'au temple du feu'),
      room('Cuisines', 'aux cuisines'),
    ],
    objectWeights: { column: 3, altar: 2, rug: 2, cushion: 1, pool: 1, cypress: 1 },
  },
  {
    id: 'isfahan-garden',
    title: "Le jardin d'Ispahan",
    rooms: [
      room('Allée des cyprès', "dans l'allée des cyprès"),
      room('Roseraie', 'dans la roseraie'),
      room('Pavillon', 'dans le pavillon'),
      room('Verger', 'dans le verger'),
      room('Orangerie', "dans l'orangerie"),
      room('Kiosque', 'dans le kiosque'),
      room('Grotte', 'dans la grotte'),
      room('Volière', 'dans la volière'),
      room('Terrasse', 'sur la terrasse'),
      room('Potager', 'dans le potager'),
    ],
    objectWeights: { cypress: 4, pool: 3, cushion: 2, rug: 1, column: 1 },
  },
  {
    id: 'caravanserai',
    title: 'Le caravansérail',
    rooms: [
      room('Cour', 'dans la cour'),
      room('Écuries', 'aux écuries'),
      room('Entrepôt', "dans l'entrepôt"),
      room('Dortoir', 'au dortoir'),
      room('Cuisines', 'aux cuisines'),
      room('Salle commune', 'dans la salle commune'),
      room('Hammam', 'au hammam'),
      room('Galerie', 'sous la galerie'),
      room('Porche', 'sous le porche'),
      room('Étable', "à l'étable"),
    ],
    objectWeights: { cushion: 3, rug: 2, pool: 2, column: 2, cypress: 1 },
  },
  {
    id: 'bazaar',
    title: 'Le bazar',
    rooms: [
      room('Souk des tisserands', 'au souk des tisserands'),
      room('Échoppe du potier', "dans l'échoppe du potier"),
      room('Marché aux épices', 'au marché aux épices'),
      room('Comptoir du changeur', 'au comptoir du changeur'),
      room('Atelier du joaillier', "à l'atelier du joaillier"),
      room('Maison des conteurs', 'à la maison des conteurs'),
      room('Hammam', 'au hammam'),
      room('Place de la fontaine', 'sur la place de la fontaine'),
      room('Souk des chaudronniers', 'au souk des chaudronniers'),
      room('Teinturerie', 'à la teinturerie'),
    ],
    objectWeights: { rug: 4, cushion: 2, column: 2, pool: 1, cypress: 1 },
  },
];
