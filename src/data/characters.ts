// The cast: characters of the Shahnameh, each with a face cut from the Shahnama of Shah Tahmasp
// (Tabriz, c. 1525-1535). Names are the usual French spellings shown to the player.

export interface Character {
  id: string;
  name: string;
  gender: 'm' | 'f';
  /** File name in src/assets/faces. */
  face: string;
}

const CAST: [id: string, name: string, gender: 'm' | 'f'][] = [
  ['afrasiyab', 'Afrasiyab', 'm'],
  ['anoushirvan', 'Anouchirvan', 'm'],
  ['arjasp', 'Arjasp', 'm'],
  ['ashkabous', 'Ashkabous', 'm'],
  ['azadeh', 'Azadeh', 'f'],
  ['bahram-gour', 'Bahram Gour', 'm'],
  ['barbad', 'Barbad', 'm'],
  ['bijan', 'Bijan', 'm'],
  ['esfandiyar', 'Esfandiyar', 'm'],
  ['garsivaz', 'Garsivaz', 'm'],
  ['giv', 'Giv', 'm'],
  ['gordafarid', 'Gordafarid', 'f'],
  ['gordiyeh', 'Gordiyeh', 'f'],
  ['gorgin', 'Gorgin', 'm'],
  ['goshtasp', 'Goshtasp', 'm'],
  ['gostaham', 'Gostaham', 'm'],
  ['goudarz', 'Goudarz', 'm'],
  ['hajir', 'Hajir', 'm'],
  ['houman', 'Houman', 'm'],
  ['houshang', 'Houshang', 'm'],
  ['iraj', 'Iraj', 'm'],
  ['jamasp', 'Jamasp', 'm'],
  ['jamshid', 'Jamshid', 'm'],
  ['keyoumars', 'Keyoumars', 'm'],
  ['manijeh', 'Manijeh', 'f'],
  ['mehrab', 'Mehrab', 'm'],
  ['nowzar', 'Nowzar', 'm'],
  ['pilsam', 'Pilsam', 'm'],
  ['rostam', 'Rostam', 'm'],
  ['siamak', 'Siamak', 'm'],
  ['siavash', 'Siavash', 'm'],
  ['sohrab', 'Sohrab', 'm'],
  ['soudabeh', 'Soudabeh', 'f'],
  ['tahmineh', 'Tahmineh', 'f'],
  ['tahmouras', 'Tahmouras', 'm'],
];

export const CHARACTERS: Character[] = CAST.map(([id, name, gender]) => ({ id, name, gender, face: `${id}.jpg` }));
export const CHARACTER_IDS: string[] = CHARACTERS.map((c) => c.id);

const FACE_URLS = import.meta.glob<string>('../assets/faces/*.jpg', { eager: true, query: '?url', import: 'default' });
const BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));

/** URL of a character's face picture (fingerprinted in the build). */
export function faceUrl(id: string): string {
  const c = BY_ID.get(id);
  const url = c && FACE_URLS[`../assets/faces/${c.face}`];
  if (!url) throw new Error(`no face for character "${id}"`);
  return url;
}
