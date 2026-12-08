/* Portraits en couleur des personas — même règle que la version mobile (frontend-mobile/src/data/portraits.ts) :
   un persona reçoit le portrait de son émotion dominante ; deux personas n'ont jamais le même visage ;
   aucune émotion reconnue → pas de portrait (initiales), jamais un visage au hasard. */
const BASE = '/static/images/portraits';
const PORTRAITS = [
  ['joie', 'portrait-01-joie', 'positive'], ['enthousiasme', 'portrait-02-enthousiasme', 'positive'],
  ['admiration', 'portrait-03-admiration', 'positive'], ['espoir', 'portrait-04-espoir', 'positive'],
  ['curiosite', 'portrait-05-curiosite', 'positive'], ['serenite', 'portrait-06-serenite', 'positive'],
  ['fierte', 'portrait-07-fierte', 'positive'], ['confusion', 'portrait-08-confusion', 'negative'],
  ['scepticisme', 'portrait-09-scepticisme', 'negative'], ['mefiance', 'portrait-10-mefiance', 'negative'],
  ['frustration', 'portrait-11-frustration', 'negative'], ['colere', 'portrait-12-colere', 'negative'],
  ['inquietude', 'portrait-13-inquietude', 'negative'], ['tristesse', 'portrait-14-tristesse', 'negative'],
  ['soulagement', 'portrait-15-soulagement', 'positive'],
].map(([key, file, family]) => ({ key, file, family }));

const SYNONYMES = {
  joie: 'joie', bonheur: 'joie', plaisir: 'joie', amusement: 'joie', humour: 'joie',
  enthousiasme: 'enthousiasme', excitation: 'enthousiasme', energie: 'enthousiasme',
  admiration: 'admiration', emerveillement: 'admiration', gratitude: 'admiration',
  espoir: 'espoir', optimisme: 'espoir', confiance: 'espoir',
  curiosite: 'curiosite', interet: 'curiosite',
  serenite: 'serenite', calme: 'serenite', apaisement: 'serenite',
  fierte: 'fierte',
  confusion: 'confusion', perplexite: 'confusion', incomprehension: 'confusion', doute: 'confusion',
  scepticisme: 'scepticisme', ironie: 'scepticisme', cynisme: 'scepticisme',
  mefiance: 'mefiance', suspicion: 'mefiance', defiance: 'mefiance',
  frustration: 'frustration', agacement: 'frustration', lassitude: 'frustration', impuissance: 'frustration', fatigue: 'frustration',
  colere: 'colere', rage: 'colere', indignation: 'colere', irritation: 'colere',
  inquietude: 'inquietude', peur: 'inquietude', anxiete: 'inquietude', crainte: 'inquietude', angoisse: 'inquietude',
  tristesse: 'tristesse', melancolie: 'tristesse', deception: 'tristesse', nostalgie: 'tristesse',
  soulagement: 'soulagement',
};
const plier = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function emotionKey(texte) {
  for (const mot of plier(texte).match(/[a-z]+/g) || []) if (SYNONYMES[mot]) return SYNONYMES[mot];
  return null;
}

/** Portrait de l'émotion, en évitant les fichiers déjà pris (Set mis à jour). */
export function pickPortrait(texte, pris) {
  const key = emotionKey(texte);
  const exact = key && PORTRAITS.find((p) => p.key === key);
  if (!exact) return null;
  const choix = [exact, ...PORTRAITS.filter((p) => p.family === exact.family && p.key !== key)].find((p) => !pris.has(p.file));
  if (!choix) return null;
  pris.add(choix.file);
  return `${BASE}/${choix.file}.webp`;
}

/** Un portrait par persona, dans l'ordre, sans doublon. */
export function portraitsDesPersonas(personas) {
  const pris = new Set();
  return personas.map((p) => pickPortrait([p.emotion_dominante_mesuree, p.etat_esprit, ...(Array.isArray(p.peurs) ? p.peurs : [])].filter(Boolean).join(' '), pris));
}
