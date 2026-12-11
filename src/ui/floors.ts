// The floor of each room, picked from its name: the same name has the same floor in every place.
// Chosen by name on the UI side, so saved games (which keep room names) get floors without migration.

export type Floor = 'grass' | 'earth' | 'flagstone' | 'tiles' | 'mosaic' | 'rock' | 'straw' | 'carpet' | 'brick';

export const FLOORS: readonly Floor[] = ['grass', 'earth', 'flagstone', 'tiles', 'mosaic', 'rock', 'straw', 'carpet', 'brick'];

// At most three rooms of a place share a floor, so an expert board (8 rooms) never looks like one big room.
const BY_FLOOR: Record<Floor, string[]> = {
  grass: ['Jardin', 'Roseraie', 'Verger'],
  earth: ['Potager', 'Entrepôt', 'Marché aux épices', 'Échoppe du potier', 'Tour de guet'],
  flagstone: ['Terrasse', 'Cour', 'Remparts', 'Porche', 'Place de la fontaine', "Salle d'armes", 'Allée des cyprès', 'Teinturerie'],
  tiles: [
    'Salle du trône',
    'Galerie',
    'Pavillon',
    'Kiosque',
    'Salle du conseil',
    'Temple du feu',
    'Orangerie',
    'Comptoir du changeur',
    'Atelier du joaillier',
  ],
  mosaic: ['Hammam'],
  rock: ['Grotte', 'Cachot', 'Donjon'],
  straw: ['Écuries', 'Étable', 'Volière'],
  carpet: ['Bibliothèque', 'Salle des banquets', 'Trésor', 'Dortoir', 'Salle commune', 'Maison des conteurs', 'Souk des tisserands'],
  brick: ['Cuisines', 'Forge', 'Souk des chaudronniers'],
};

export const FLOOR_OF: Readonly<Record<string, Floor>> = Object.fromEntries(
  FLOORS.flatMap((floor) => BY_FLOOR[floor].map((name) => [name, floor] as const)),
);

/** The floor of a room; a name not in the table (an older or unknown room) gets flagstones. */
export const floorOf = (roomName: string): Floor => FLOOR_OF[roomName] ?? 'flagstone';
