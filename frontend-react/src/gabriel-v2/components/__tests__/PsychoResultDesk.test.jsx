/**
 * Affichage ordinateur des résultats du Psychologue (maquette « démonstration »).
 * La complétude (chaque phrase du backend affichée) est vérifiée sur les deux
 * vraies analyses dans PsychologueView.real.test.jsx ; ici : la navigation,
 * et ce qui ne doit JAMAIS apparaître, vérifié sur toutes les vues à la fois.
 */
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, within, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PsychoResultDesk } from '../PsychoResultDesk.jsx';
import REEL from './fixtures/psychologue-analyse-reelle.json';
import YOUTUBE from './fixtures/psychologue-analyse-youtube.json';
import { parcourirDesk } from './parcourirDesk.js';
import ONTO from './fixtures/ontologie-2.0.json';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function afficher(data, props = {}) {
  const user = userEvent.setup();
  const onGoToStratege = vi.fn();
  const onGoToCreateur = vi.fn();
  render(<PsychoResultDesk data={data} onReset={() => {}} onGoToStratege={onGoToStratege} onGoToCreateur={onGoToCreateur} {...props} />);
  return { user, onGoToStratege, onGoToCreateur };
}
const espaces = () => within(screen.getByRole('tablist', { name: 'Espaces du Psychologue' })).getAllByRole('tab');

describe('Navigation de la maquette', () => {
  it('propose les cinq espaces dans l’ordre de lecture, et s’ouvre sur la Synthèse', () => {
    afficher(REEL);
    expect(espaces().map((t) => t.textContent)).toEqual(['Synthèse', 'Dashboard', 'Psychologie', 'Stratégie', `Personas (${REEL.personas.length})`]);
    expect(screen.getByRole('tab', { name: 'Synthèse' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Ce que dit cette audience')).toBeInTheDocument();
  });

  it('range le Dashboard en six vues, une à la fois', async () => {
    const { user } = afficher(REEL);
    await user.click(screen.getByRole('tab', { name: 'Dashboard' }));
    const vues = within(screen.getByRole('group', { name: 'Vues du Dashboard' })).getAllByRole('button');
    expect(vues.map((b) => b.textContent)).toEqual(['Vue générale', 'Émotions & opinions', 'Thématiques', 'Segments', 'Langage', 'Sources & qualité']);
    expect(screen.queryByText('Groupes comportementaux')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Segments' }));
    expect(screen.getByText('Groupes comportementaux')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Segments' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('lit la Psychologie chapitre par chapitre', async () => {
    const { user } = afficher(REEL);
    await user.click(screen.getByRole('tab', { name: 'Psychologie' }));
    const nav = screen.getByRole('navigation', { name: 'Chapitres de psychologie' });
    expect(within(nav).getAllByRole('button')).toHaveLength(7);
    await user.click(within(nav).getByRole('button', { name: /Mécanismes psychologiques/ }));
    expect(screen.getByText('Lecture psychologique')).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: /Mécanismes psychologiques/ })).toHaveAttribute('aria-current', 'page');
  });

  it('dit qu’un chapitre est vide plutôt que d’inventer', async () => {
    const { user } = afficher({ ...REEL, transformation: {} });
    await user.click(screen.getByRole('tab', { name: 'Psychologie' }));
    await user.click(screen.getByRole('button', { name: /Trajectoires de transformation/ }));
    expect(screen.getByText(/Rien n'a été inventé/)).toBeInTheDocument();
  });

  it('ouvre un persona, ses compartiments, puis la comparaison', async () => {
    const { user } = afficher(REEL);
    await user.click(screen.getByRole('tab', { name: /^Personas/ }));
    expect(screen.getAllByRole('button', { name: /Explorer le profil/ })).toHaveLength(REEL.personas.length);
    await user.click(screen.getAllByRole('button', { name: /Explorer le profil/ })[0]);
    expect(screen.getByRole('heading', { level: 2, name: REEL.personas[0].nom })).toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: 'Compartiments du persona' })).getAllByRole('button')).toHaveLength(6);
    await user.click(screen.getByRole('button', { name: /Tous les profils/ }));
    await user.click(screen.getByRole('button', { name: 'Comparer les personas' }));
    const tableau = screen.getByRole('table');
    REEL.personas.forEach((p) => expect(within(tableau).getByText(p.nom)).toBeInTheDocument());
  });

  it('mène de la Synthèse aux personas, puis au Stratège et au Créateur', async () => {
    const { user, onGoToStratege, onGoToCreateur } = afficher(REEL);
    await user.click(screen.getByRole('button', { name: /Voir les personas/ }));
    expect(screen.getByRole('tab', { name: /^Personas/ })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('button', { name: /Construire la stratégie/ }));
    expect(onGoToStratege).toHaveBeenCalledWith(REEL);
    await user.click(screen.getByRole('button', { name: /Passer au Créateur/ }));
    expect(onGoToCreateur).toHaveBeenCalledWith(REEL);
  });

  it('ouvre le panneau des sources et le referme', async () => {
    const { user } = afficher(REEL);
    await user.click(screen.getByRole('button', { name: /Sources & méthode/ }));
    const panneau = screen.getByRole('complementary', { name: 'Fondements de l’analyse' });
    expect(within(panneau).getByText(`${REEL.meta.total_commentaires} commentaires collectés`)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Fermer les sources' }));
    expect(screen.queryByRole('complementary', { name: 'Fondements de l’analyse' })).toBeNull();
  });
});

describe('Ce qui ne doit jamais apparaître, sur aucune vue', () => {
  it.each([['texte libre', REEL], ['vidéo YouTube', YOUTUBE]])('%s : ni objet brut, ni markdown, ni valeur vide', async (_n, data) => {
    const { user } = afficher(data);
    const { texte } = await parcourirDesk(user);
    expect(texte.length).toBeGreaterThan(5000);       // le parcours a bien tout lu
    expect(texte).not.toContain('[object Object]');
    expect(texte).not.toMatch(/\*\*/);
    expect(texte).not.toMatch(/\bundefined\b|\bNaN\b/);
  }, 30000);

  it('n’affiche pas la confiance que l’IA s’attribue elle-même (problème 14)', async () => {
    const data = { ...REEL,
      personas: REEL.personas.map((p) => ({ ...p, confiance: 0.8317 })),
      interpretation: { ...REEL.interpretation,
        psychologique: { ...REEL.interpretation.psychologique, confidence_score: 0.9173 },
        socio_culturelle: { ...REEL.interpretation.socio_culturelle, confidence_score: 0.9173 } } };
    const { user } = afficher(data);
    const { texte } = await parcourirDesk(user);
    for (const v of ['0.8317', '83.17', '83 %', '83%', '0.9173', '91.73', '92 %', '92%', 'Fiabilité du persona']) expect(texte).not.toContain(v);
  }, 30000);

  it('masque les espaces vides', () => {
    afficher({ ...REEL, personas: [], interpretation: {}, psychologie: {}, emotions: {}, aspirations: {}, marketing: {}, culturel: {},
      identitaire: {}, transformation: {}, marches_caches: {}, livrables_statistiques: {}, grille_psychologique: {}, recommandations: {} });
    expect(espaces().map((t) => t.textContent)).toEqual(['Synthèse', 'Dashboard']);
  });

  it('reste propre sur un rapport presque vide', () => {
    afficher({ meta: { total_commentaires: 3 }, dashboard: {}, brief: {} });
    expect(screen.getByText('Résultats')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\[object Object\]|undefined|NaN/);
  });
});

describe('Signaux et portraits', () => {
  it('signale une analyse faite en mode dégradé (problème 4)', () => {
    afficher({ ...REEL, meta: { ...REEL.meta, avertissements: ['Bibliothèque de connaissances indisponible.'] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Bibliothèque de connaissances indisponible.');
  });

  it('donne un visage stable à chaque persona, et des initiales si la photo ne charge pas', async () => {
    const { user } = afficher(REEL);
    await user.click(screen.getByRole('tab', { name: /^Personas/ }));
    const nom = REEL.personas[0].nom;
    const src = screen.getByAltText(`Portrait illustratif de ${nom}`).getAttribute('src');
    expect(src).toMatch(/\/static\/images\/portraits\/portrait-\d+-[\w-]+\.webp$/);
    cleanup();
    const second = afficher(REEL);
    await second.user.click(screen.getByRole('tab', { name: /^Personas/ }));
    const img = screen.getByAltText(`Portrait illustratif de ${nom}`);
    expect(img.getAttribute('src')).toBe(src);
    await act(async () => { fireEvent.error(img); });
    expect(document.querySelector('.psy-persona-fallback').textContent).toMatch(/^[A-ZÀ-Ý]{1,2}$/);
  });
});

describe('Chargement progressif (problème 18)', () => {
  const base = { meta: { total_commentaires: 10 }, dashboard: { positions: { favorable: { count: 4, pct: 40 } } }, brief: {}, analysis_id: 'a1' };
  const complet = { ...base, brief: { qui: 'Des curieux exigeants.' }, recommandations: { verite_de_l_audience: 'Ils veulent des preuves.' },
    personas: [{ nom: 'Paul', etat_esprit: 'Prudent' }] };

  it('reste sur l’espace choisi quand la suite de l’analyse arrive', async () => {
    const user = userEvent.setup();
    const props = { onReset: () => {}, onGoToStratege: () => {} };
    const { rerender } = render(<PsychoResultDesk data={base} partial {...props} />);
    expect(screen.getByRole('status')).toHaveTextContent('Les premiers chiffres sont prêts');
    await user.click(screen.getByRole('tab', { name: 'Dashboard' }));
    rerender(<PsychoResultDesk data={complet} {...props} />);
    expect(screen.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('status')).toBeNull();
    expect(espaces().map((t) => t.textContent)).toContain('Personas (1)');
  });

  it('remplit la Synthèse sur place quand la lecture arrive', () => {
    const props = { onReset: () => {}, onGoToStratege: () => {} };
    const { rerender } = render(<PsychoResultDesk data={base} partial {...props} />);
    expect(screen.getByText(/pas encore disponible/)).toBeInTheDocument();
    rerender(<PsychoResultDesk data={complet} {...props} />);
    expect(screen.getByRole('tab', { name: 'Synthèse' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { level: 2, name: 'Des curieux exigeants.' })).toBeInTheDocument();
  });

  it('ne propose ni Stratège ni Créateur tant que l’analyse est partielle', async () => {
    const { user } = afficher(complet, { partial: true });
    await user.click(screen.getByRole('tab', { name: /^Personas/ }));
    expect(screen.queryByRole('button', { name: /Construire la stratégie|Passer au Créateur/ })).toBeNull();
  });
});

describe('Lectures déjà corrigées, gardées sur l’ordinateur', () => {
  it('affiche les courants de pensée avec leurs exemples (problèmes 27-28)', async () => {
    const { user } = afficher({ ...REEL, courants_de_pensee: { commentaires_lus: 120, pct_sans_opinion: 30,
      courants: [{ nom: 'Défiance envers les élites', pct: 42.5, nb_commentaires: 51, these: 'Les élus ne représentent plus le peuple.', exemples: ['Ils se servent, point.'] }] } });
    await user.click(screen.getByRole('tab', { name: 'Psychologie' }));
    await user.click(screen.getByRole('button', { name: /Dynamiques collectives/ }));
    expect(screen.getByText('Courants de pensée')).toBeInTheDocument();
    expect(screen.getAllByText('Défiance envers les élites').length).toBeGreaterThan(0);
    expect(screen.getByText('42,5 %')).toBeInTheDocument();
    expect(screen.getByText(/Ils se servent, point\./)).toBeInTheDocument();
    expect(screen.getByText(/30 % des commentaires n'expriment pas d'opinion/)).toBeInTheDocument();
  });

  it('traduit le code interne d’ancrage d’un persona (problème 31)', async () => {
    const { user } = afficher({ ...REEL, personas: [{ nom: 'Paul', cluster_grounding_reason: 'aucun_cluster_mesure' }] });
    await user.click(screen.getByRole('tab', { name: /^Personas/ }));
    await user.click(screen.getByRole('button', { name: /Explorer le profil/ }));
    await user.click(screen.getByRole('button', { name: 'Fondements' }));
    expect(screen.getByText(/Aucun groupe mesuré pour cette vidéo/)).toBeInTheDocument();
    expect(screen.queryByText('aucun_cluster_mesure')).toBeNull();
  });

  it('écrit « Non mesuré » et un tiret pour un indicateur sans score (problème 10)', async () => {
    const { user } = afficher({ ...REEL, kpis: { alignement: { score: null, label: 'Non mesuré', description: 'Lecture du sens indisponible.' }, engagement: { score: 62, label: 'Fort' } } });
    await user.click(screen.getByRole('tab', { name: 'Dashboard' }));
    expect(screen.getByText('Non mesuré')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByText('62')).toBeInTheDocument();
  });

  it('dit quelle part des commentaires n’exprime aucune émotion (problème 6)', async () => {
    const { user } = afficher({ ...REEL, dashboard: { ...REEL.dashboard, no_emotion_pct: 24 } });
    await user.click(screen.getByRole('tab', { name: 'Dashboard' }));
    expect(screen.getByText('24 % sans émotion')).toBeInTheDocument();
  });

  it('masque les positions vides et écrit les camps en clair', async () => {
    const { user } = afficher(REEL);
    await user.click(screen.getByRole('tab', { name: 'Dashboard' }));
    await user.click(screen.getByRole('button', { name: 'Émotions & opinions' }));
    const carte = screen.getByRole('heading', { name: 'Positions' }).closest('section');
    expect(within(carte).getByText('Opposé')).toBeInTheDocument();
    expect(within(carte).getByText('Nuancé')).toBeInTheDocument();
    expect(within(carte).queryByText('Hors sujet')).toBeNull();
    expect(within(carte).queryByText('Ironique')).toBeNull();
  });

  it('montre les chiffres courts au bon endroit : scores, parts, effectifs', async () => {
    const { user } = afficher(REEL);
    const { parEspace } = await parcourirDesk(user);
    for (const [, v] of Object.entries(REEL.kpis)) expect(parEspace.Dashboard).toContain(`${Math.round(v.score)} / 100`);
    expect(parEspace.Dashboard).toContain('30 %');                       // favorables
    expect(parEspace.Dashboard).toContain('2 cmnt');                     // effectif des opposés
    expect(parEspace.Synthèse).toContain(`${REEL.meta.total_commentaires}`);
  }, 30000);

  it('n’écrit jamais « ♥ 0 » ni un auteur « inconnu » dans les commentaires', async () => {
    const { user } = afficher(REEL);
    const { texte } = await parcourirDesk(user);
    expect(texte).not.toMatch(/♥ 0|inconnu/);
  }, 30000);
});

describe('Personas incomplets', () => {
  it('ne laisse aucun titre sans contenu, et le dit', async () => {
    const { user } = afficher({ ...REEL, personas: [{ nom: 'Le Minimal' }] });
    await user.click(screen.getByRole('tab', { name: /^Personas/ }));
    await user.click(screen.getByRole('button', { name: /Explorer le profil/ }));
    for (const c of ['Psychologie', 'Douleurs et besoins', 'Comportements', 'Aspirations']) {
      await user.click(screen.getByRole('button', { name: c }));
      const article = document.querySelector('.psy-persona-detail article');
      for (const titre of article.querySelectorAll('.psy-section')) {
        expect(titre.querySelector('.psy-empty, p, ul, ol, dl, .desktop-message, .desktop-statement')).not.toBeNull();
      }
      expect(article.querySelector('.psy-empty')).not.toBeNull();
    }
    expect(screen.queryByText('Ombre · Jung')).toBeNull();
  });

  it('ne montre pas deux fois la même émotion', async () => {
    const { user } = afficher({ ...REEL, personas: [{ nom: 'Le Test', emotion_dominante_mesuree: 'Curiosité' }] });
    const { texte } = await parcourirDesk(user);
    // Une fois dans la fiche (compartiment Psychologie), une fois dans la comparaison : jamais en double dans une même vue.
    await user.click(screen.getByRole('tab', { name: /^Personas/ }));
    await user.click(screen.getByRole('button', { name: /Explorer le profil/ }));
    await user.click(screen.getByRole('button', { name: 'Psychologie' }));
    expect(screen.getAllByText('Curiosité')).toHaveLength(1);
    expect(texte).toContain('Curiosité');
  }, 30000);

  it('propose le Créateur en fin de lecture même sans Stratégie ni Personas', async () => {
    const { user, onGoToCreateur } = afficher({ ...REEL, personas: [], recommandations: {}, marketing: {}, marches_caches: {}, identitaire: {} });
    const tous = espaces();
    await user.click(tous[tous.length - 1]);
    await user.click(screen.getByRole('button', { name: /Passer au Créateur/ }));
    expect(onGoToCreateur).toHaveBeenCalled();
  });
});

describe('Objets analytiques 2.0 : sujets et douleurs', () => {
  const avec = (onto) => ({ ...REEL, ...onto });

  it('montre le top des sujets et des douleurs côte à côte, sans compléter à cinq', () => {
    afficher(avec(ONTO));
    const sujets = screen.getAllByRole('button', { name: /^Explorer : / }).map((b) => b.getAttribute('aria-label'));
    // Maquette : « Ce qui fait mal » (douleurs) précède « Sujets dominants ».
    expect(sujets).toEqual(['Explorer : Peur de se faire arnaquer', 'Explorer : Sentiment d’être ignoré',
      'Explorer : Prix jugé trop élevé', 'Explorer : Qualité du service client']);
    expect(screen.getByText('42,9 % · 3 cmnt')).toBeInTheDocument();
    expect(screen.queryByText('ont')).toBeNull();
  });

  it('ouvre l’explorateur (4 vues) sans appel réseau, avec les commentaires sources', async () => {
    const reseau = vi.spyOn(globalThis, 'fetch');
    const { user } = afficher(avec(ONTO));
    await user.click(screen.getByRole('button', { name: 'Explorer : Peur de se faire arnaquer' }));
    const panneau = screen.getByRole('complementary', { name: 'Explorateur d’objet' });
    expect(within(within(panneau).getByRole('group', { name: 'Vues de l’explorateur' })).getAllByRole('button').map((b) => b.textContent))
      .toEqual(['Aperçu', 'Données associées', 'Interprétation', 'Sources']);
    expect(within(panneau).getByText('Phénomène secondaire')).toBeInTheDocument();
    await user.click(within(panneau).getByRole('button', { name: 'Sources' }));
    expect(within(panneau).getByText(/J'ai peur de me faire arnaquer/)).toBeInTheDocument();
    expect(within(panneau).getByText('explicite')).toBeInTheDocument();
    expect(reseau).not.toHaveBeenCalled();
    await user.click(within(panneau).getByRole('button', { name: 'Fermer l’explorateur' }));
    expect(screen.queryByRole('complementary', { name: 'Explorateur d’objet' })).toBeNull();
  });

  it('passe d’un objet à un objet lié (co-occurrence)', async () => {
    const { user } = afficher(avec(ONTO));
    await user.click(screen.getByRole('button', { name: 'Explorer : Qualité du service client' }));
    const panneau = screen.getByRole('complementary', { name: 'Explorateur d’objet' });
    await user.click(within(panneau).getByRole('button', { name: 'Données associées' }));
    await user.click(within(panneau).getByRole('button', { name: /Sentiment d’être ignoré/ }));
    expect(within(panneau).getByRole('heading', { name: 'Sentiment d’être ignoré' })).toBeInTheDocument();
  });

  it('s’ouvre aussi depuis le Dashboard et la Psychologie', async () => {
    const { user } = afficher(avec(ONTO));
    await user.click(screen.getByRole('tab', { name: 'Dashboard' }));
    await user.click(screen.getByRole('button', { name: 'Thématiques' }));
    expect(screen.getAllByRole('button', { name: /^Explorer : / })).toHaveLength(5);
    // Le signal faible (un seul commentaire) n'est pas dans les classements, mais à part, et explorable.
    await user.click(screen.getByRole('button', { name: 'Explorer : Remerciements au créateur' }));
    expect(screen.getAllByText('Signal faible').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('tab', { name: 'Psychologie' }));
    await user.click(screen.getByRole('button', { name: /Émotions et douleurs/ }));
    await user.click(screen.getByRole('button', { name: 'Explorer : Sentiment d’être ignoré' }));
    expect(screen.getByRole('complementary', { name: 'Explorateur d’objet' })).toBeInTheDocument();
  });

  it('une analyse ancienne (sans objets) garde l’affichage d’avant', () => {
    afficher(REEL);
    expect(screen.queryAllByRole('button', { name: /^Explorer : / })).toHaveLength(0);
    expect(screen.getByText('Sujets dominants')).toBeInTheDocument();
  });

  it('un classement indisponible le dit, et retombe sur l’affichage d’avant', async () => {
    const { user } = afficher(avec({ ontology: { ...ONTO.ontology, status: 'unavailable', reason: 'Le classement n’a pas abouti.', objects: [] } }));
    expect(screen.queryAllByRole('button', { name: /^Explorer : / })).toHaveLength(0);
    await user.click(screen.getByRole('tab', { name: 'Dashboard' }));
    await user.click(screen.getByRole('button', { name: 'Thématiques' }));
    expect(screen.getByText(/Le classement n’a pas abouti\./)).toBeInTheDocument();
  });
});

describe('Objets 2.0 : classement en cours', () => {
  it('dit « en cours » et garde l’affichage habituel en attendant', () => {
    render(<PsychoResultDesk data={{ ...REEL, ontology: { schema_version: '2.0', status: 'pending', objects: [] } }} onReset={() => {}} />);
    expect(screen.getByRole('status', { name: '' }) || true).toBeTruthy();
    expect(screen.getByText(/classement en cours/)).toBeInTheDocument();
    expect(screen.getByText('Sujets dominants')).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Explorer : / })).toHaveLength(0);
  });
});
