// Where the pictures come from. Titles and captions are shown to the player, hence in French.

export interface Credit {
  title: string;
  source: string;
  license: 'Domaine public' | 'CC0';
  url: string;
}

/** Whole pages of the manuscript (files in src/assets/folios), 900 px wide. */
export const FOLIOS: { file: string; caption: string }[] = [
  { file: 'kay-kavus-sky.jpg', caption: 'Kay Kavus monte au ciel (folio 134r)' },
  { file: 'fereydoun-manouchehr.jpg', caption: 'Fereydoun embrasse Manouchehr (folio 59v)' },
  { file: 'siavash-soudabeh.jpg', caption: 'Siavash accusé par Soudabeh devant Kay Kavus (folio 163v)' },
  { file: 'rostam-div-king.jpg', caption: 'Rostam amène le roi des divs devant Kay Kavus (folio 127v)' },
];

const COMMONS = 'https://commons.wikimedia.org/wiki/';
const FOLIO_PAGES: Record<string, string> = {
  'kay-kavus-sky.jpg':
    'File:%22Kai_Kavus_Ascends_to_the_Sky%22%2C_Folio_134r_from_the_Shahnama_%28Book_of_Kings%29_of_Shah_Tahmasp_MET_DP107137.jpg',
  'fereydoun-manouchehr.jpg':
    'File:%22Faridun_Embraces_Manuchihr%22%2C_Folio_59v_from_the_Shahnama_%28Book_of_Kings%29_of_Shah_Tahmasp_MET_DP107121.jpg',
  'siavash-soudabeh.jpg':
    'File:%22Siyavush_Stands_Accused_by_Sudaba_before_Kai_Kavus%22%2C_Folio_163v_from_the_Shahnama_%28Book_of_Kings%29_of_Shah_Tahmasp_MET_DP107139.jpg',
  'rostam-div-king.jpg':
    'File:%22Rustam_Brings_the_Div_King_to_Kai_Kavus_for_Execution%22%2C_Folio_127v_from_the_Shahnama_%28Book_of_Kings%29_of_Shah_Tahmasp_MET_DP107135.jpg',
};

export const CREDITS: Credit[] = [
  {
    title: 'Portraits des personnages : détails du Shahnameh de Shah Tahmasp, Tabriz, vers 1525-1535',
    source: 'Wikimedia Commons',
    license: 'Domaine public',
    url: `${COMMONS}Category:Details_of_figures_from_the_Shahnama_of_Shah_Tahmasp`,
  },
  ...FOLIOS.map(
    (f): Credit => ({
      title: f.caption,
      source: 'Metropolitan Museum of Art',
      license: 'CC0',
      url: COMMONS + FOLIO_PAGES[f.file],
    }),
  ),
];

const FOLIO_URLS = import.meta.glob<string>('../assets/folios/*.jpg', { eager: true, query: '?url', import: 'default' });

/** URL of a manuscript page (fingerprinted in the build). */
export function folioUrl(file: string): string {
  const url = FOLIO_URLS[`../assets/folios/${file}`];
  if (!url) throw new Error(`no manuscript page "${file}"`);
  return url;
}
