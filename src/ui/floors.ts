// The floor of each room, picked from its name: the same name has the same floor in every place.
// Chosen by name on the UI side, so saved games (which keep room names) get floors without migration.

export type Floor = 'grass' | 'earth' | 'flagstone' | 'tiles' | 'mosaic' | 'rock' | 'straw' | 'carpet' | 'brick';

export const FLOORS: readonly Floor[] = ['grass', 'earth', 'flagstone', 'tiles', 'mosaic', 'rock', 'straw', 'carpet', 'brick'];

const BY_FLOOR: Record<Floor, string[]> = {
  grass: ['Jardin', 'Allée des cyprès', 'Roseraie', 'Verger', 'Orangerie'],
  earth: ['Potager', 'Entrepôt', 'Marché aux épices'],
  flagstone: ['Terrasse', 'Cour', 'Remparts', 'Porche', 'Place de la fontaine', 'Temple du feu', 'Donjon', 'Tour de guet', "Salle d'armes"],
  tiles: ['Salle du trône', 'Galerie', 'Pavillon', 'Kiosque', 'Salle du conseil', 'Trésor'],
  mosaic: ['Hammam'],
  rock: ['Grotte', 'Cachot'],
  straw: ['Écuries', 'Étable', 'Volière'],
  carpet: [
    'Bibliothèque',
    'Salle des banquets',
    'Dortoir',
    'Salle commune',
    'Maison des conteurs',
    'Souk des tisserands',
    'Comptoir du changeur',
    'Atelier du joaillier',
  ],
  brick: ['Cuisines', 'Forge', 'Échoppe du potier', 'Souk des chaudronniers', 'Teinturerie'],
};

export const FLOOR_OF: Readonly<Record<string, Floor>> = Object.fromEntries(
  FLOORS.flatMap((floor) => BY_FLOOR[floor].map((name) => [name, floor] as const)),
);

/** The floor of a room; a name not in the table (an older or unknown room) gets flagstones. */
export const floorOf = (roomName: string): Floor => FLOOR_OF[roomName] ?? 'flagstone';
